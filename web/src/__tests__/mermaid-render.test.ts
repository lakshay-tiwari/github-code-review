import { describe, expect, it } from "vitest";
import { diagramKind } from "@/lib/mermaid-render";

describe("diagramKind", () => {
  it("labels diagrams by their first statement", () => {
    expect(diagramKind("flowchart TD\n A --> B")).toBe("Architecture Diagram");
    expect(diagramKind("graph LR\n A --> B")).toBe("Architecture Diagram");
    expect(diagramKind("sequenceDiagram\n A->>B: hi")).toBe("Sequence Diagram");
    expect(diagramKind("%% comment\nerDiagram\n A ||--o{ B : has")).toBe("Entity Relationship");
    expect(diagramKind("classDiagram\n class A")).toBe("Class Diagram");
    expect(diagramKind("stateDiagram-v2\n [*] --> A")).toBe("State Diagram");
  });

  it("falls back to a generic label", () => {
    expect(diagramKind("something odd")).toBe("Diagram");
    expect(diagramKind("")).toBe("Diagram");
  });
});
