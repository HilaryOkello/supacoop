import { CreateCoopForm } from "@/components/coop/CreateCoopForm";

export default function NewCoopPage() {
  return (
    <div className="max-w-2xl mx-auto px-4 sm:px-6 py-12">
      <div className="mb-10">
        <p className="label-caps text-muted-foreground mb-2">
          On-chain · Permissionless
        </p>
        <h1
          className="text-6xl text-foreground leading-none"
          style={{ fontFamily: "var(--font-display)" }}
        >
          Launch a
          <br />
          <span className="text-primary">Cooperative</span>
        </h1>
        <div className="h-px bg-primary mt-6" />
      </div>

      <CreateCoopForm />
    </div>
  );
}
