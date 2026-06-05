import Link from "next/link";
import { Card, CardContent, CardHeader } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { truncateAddress } from "@/lib/freighter";
import type { CoopWithId } from "@/lib/types";

interface CoopCardProps {
  coop: CoopWithId;
}

export function CoopCard({ coop }: CoopCardProps) {
  return (
    <Link href={`/coop/${coop.id}`} className="block group">
      <Card className="bg-card border-border hover:border-primary transition-colors cursor-pointer">
        <CardHeader className="pb-2">
          <div className="section-rule">
            <span className="label-caps">Coop #{coop.id}</span>
          </div>
          <h2
            className="text-3xl text-foreground mt-2 group-hover:text-primary transition-colors"
            style={{ fontFamily: "var(--font-display)" }}
          >
            {coop.name}
          </h2>
        </CardHeader>
        <CardContent className="flex items-center justify-between pt-0">
          <div className="flex items-center gap-4">
            <span className="label-caps">
              Admin:{" "}
              <span className="text-foreground font-mono text-xs">
                {truncateAddress(coop.admin)}
              </span>
            </span>
            <span className="label-caps">
              Insurance:{" "}
              <span className="text-primary">
                {(coop.insurance_bps / 100).toFixed(1)}%
              </span>
            </span>
          </div>
          <Badge
            variant={coop.active ? "default" : "secondary"}
            className={
              coop.active
                ? "bg-primary text-primary-foreground label-caps"
                : "label-caps"
            }
          >
            {coop.active ? "Active" : "Inactive"}
          </Badge>
        </CardContent>
      </Card>
    </Link>
  );
}
