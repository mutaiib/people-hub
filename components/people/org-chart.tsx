import { Card } from "@astryxdesign/core/Card";
import { TreeList } from "@astryxdesign/core/TreeList";
import type { TreeListItemData } from "@astryxdesign/core/TreeList";
import { PersonAvatar } from "@/components/ui/person";
import { TextLink } from "@/components/ui/link";
import { withFrom } from "@/components/ui/crumbs";
import { ORG_TEXT } from "@/components/people/text";
import { buildOrgTree, type OrgChartRow, type OrgNode } from "@/lib/domain/org-tree";
import { PeopleEmpty } from "@/components/people/empty";

/** The levels open at first: the top two. */
const OPEN_LEVELS = 2;

function toItem(node: OrgNode<OrgChartRow>, depth: number): TreeListItemData {
  const { person } = node;
  return {
    id: person.id,
    startContent: <PersonAvatar name={person.fullName} size="md" />,
    label: <TextLink href={withFrom(`/people/${person.id}`, "people")}>{person.fullName}</TextLink>,
    description: node.teamCount > 0 ? `${person.jobTitle} · ${ORG_TEXT.inTeam(node.teamCount)}` : person.jobTitle,
    children: node.children.length > 0 ? node.children.map((child) => toItem(child, depth + 1)) : undefined,
    isExpanded: node.children.length > 0 && depth < OPEN_LEVELS,
  };
}

/** Everyone who has not left, under their manager. Wide trees scroll sideways inside the card, never the page. */
export function OrgChart({ rows }: { rows: OrgChartRow[] }) {
  const items = buildOrgTree(rows).map((node) => toItem(node, 1));
  if (items.length === 0) return <PeopleEmpty title={ORG_TEXT.empty} />;
  return (
    <Card>
      <div className="ph-org-chart overflow-x-auto">
        <div className="min-w-max">
          <TreeList items={items} variant="lineGuides" density="balanced" aria-label={ORG_TEXT.treeLabel} />
        </div>
      </div>
    </Card>
  );
}
