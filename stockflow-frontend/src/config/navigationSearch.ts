import type { NavigationGroup } from "./navigation";

function normalize(value: string): string {
    return value.normalize("NFD").replace(/[\u0300-\u036f]/g, "").toLowerCase().trim();
}

/** Only filters already-authorized navigation items; never grants access. */
export function filterNavigationGroups(groups: readonly NavigationGroup[], query: string): NavigationGroup[] {
    const tokens = normalize(query).split(/\s+/).filter(Boolean);
    if (tokens.length === 0) return [...groups];

    return groups.map(group => ({
        ...group,
        items: group.items.filter(item => {
            const haystack = normalize(`${group.label} ${item.label} ${item.path.replace(/[-/]/g, " ")}`);
            return tokens.every(token => haystack.includes(token));
        }),
    })).filter(group => group.items.length > 0);
}
