import type { Plugin } from "vite-plus";
import { INTERNAL_NAMES } from "./internal-names.ts";

type Node = { type: string; [key: string]: unknown };
type PropertyList = { names: string[]; includes: string[] };

const SOURCE = "src";

const isNode = (value: unknown): value is Node => typeof (value as Node | null)?.type === "string";

const childrenOf = (node: Node): Node[] => Object.values(node).flat().filter(isNode);

const nameOf = (node: unknown): string => {
	const { name, value } = node as { name?: string; value?: unknown };
	return name ?? String(value);
};

const LISTS: Record<string, string> = {
	ObjectExpression: "properties",
	ObjectPattern: "properties",
	TSTypeLiteral: "members",
	TSInterfaceBody: "body",
};

const ownNames = (list: Node): string[] =>
	(list[LISTS[list.type]] as Node[]).flatMap(({ key, computed }) =>
		key === undefined || computed ? [] : [nameOf(key)],
	);

/** The names a type declares, and the types it takes more names from. */
const propertiesOf = (type: Node): PropertyList => {
	if (type.type in LISTS) return { names: ownNames(type), includes: [] };
	if (type.type === "TSFunctionType") return { names: [], includes: [] };
	const parts = childrenOf(type).map(propertiesOf);
	return {
		names: parts.flatMap(({ names }) => names),
		includes: [
			...(type.type === "Identifier" ? [nameOf(type)] : []),
			...parts.flatMap(({ includes }) => includes),
		],
	};
};

const DECLARATIONS = new Set(["TSTypeAliasDeclaration", "TSInterfaceDeclaration"]);

const spreads = (node: Node): boolean =>
	node.type === "ObjectExpression" &&
	(node.properties as Node[]).some(({ type }) => type === "SpreadElement");

const allNamesOf = (list: PropertyList, declared: Map<string, PropertyList>): Set<string> => {
	const names = new Set(list.names);
	const followed = new Set(list.includes);
	for (const include of followed) {
		const type = declared.get(include);
		type?.names.forEach((name) => names.add(name));
		type?.includes.forEach((name) => followed.add(name));
	}
	return names;
};

const sharedLetter = (names: Set<string>): string | null => {
	const holders = new Map<string, string>();
	for (const name of names) {
		const built = INTERNAL_NAMES[name] ?? name;
		const holder = holders.get(built);
		if (holder !== undefined) return `${holder} and ${name} both become ${built}`;
		holders.set(built, name);
	}
	return null;
};

/**
 * Fails the build when two properties of one object would be shortened to the
 * same letter, since one would then silently overwrite the other.
 */
export const checkInternalNames = (): Plugin => ({
	name: "ekrina:check-internal-names",
	async buildStart() {
		const lists: PropertyList[] = [];
		const declared = new Map<string, PropertyList>();
		const spreading: { file: string; names: string[] }[] = [];
		const read = (node: Node, file: string): void => {
			if (node.type === "ClassBody") this.error(`${file}: this check doesn't read classes`);
			if (spreads(node)) spreading.push({ file, names: ownNames(node) });
			if (node.type in LISTS) lists.push({ names: ownNames(node), includes: [] });
			if (DECLARATIONS.has(node.type)) {
				const { id, typeParameters: _, ...type } = node;
				const list = propertiesOf(type as Node);
				declared.set(nameOf(id), list);
				lists.push(list);
			}
			for (const child of childrenOf(node)) read(child, file);
		};
		for (const file of await this.fs.readdir(SOURCE)) {
			const code = await this.fs.readFile(`${SOURCE}/${file}`, { encoding: "utf8" });
			read(this.parse(code, { lang: "ts" }) as unknown as Node, file);
		}
		for (const list of lists) {
			const shared = sharedLetter(allNamesOf(list, declared));
			if (shared !== null) this.error(`scripts/internal-names.ts: ${shared} on one object`);
		}
		// The names a spread adds aren't visible here, so the object has to match a
		// declared type, whose names are.
		const declaredNames = [...declared.values()].map((type) => allNamesOf(type, declared));
		for (const { file, names } of spreading) {
			const matches = declaredNames.some((type) => names.every((name) => type.has(name)));
			if (names.length === 0 || !matches) {
				this.error(`${file}: can't tell which names { ...spread, ${names} } holds`);
			}
		}
	},
});
