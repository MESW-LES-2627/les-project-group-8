# Assess three Iteration 3 design pattern instances

- **Who:** João Cerqueira.
- **Tools:** Codex desktop (GPT-6), PDF workflow, repository inspection and web research.
- **Outcome:** Created an [English PDF assessment](https://github.com/MESW-LES-2627/les-project-group-8/blob/c597a305/output/pdf/iteration-3-design-patterns-assessment.pdf) of Strategy, State and Dependency Injection against the professor's three-part rubric.
- **Delegated:** Checked the current code and existing design report, assessed each pattern's concrete problem, role mapping and alternatives, verified Fowler and GoF-related sources, and prepared diagrams and a documentation versus code-enhancement plan.
- **What we decided ourselves, and why:** João selected these three candidates for the iteration; the report preserves State's derived-state implementation instead of recommending a synthetic transition.
- **How we checked:** Compared claims with code at `5cec7a4`, verified the cited external source pages, rendered all five PDF pages, inspected the diagrams and checked that the PDF's 33 links are present.
- **Where it was wrong:** The State figure abbreviated four members as `require_*(); public?`, which was ambiguous. Replaced that label with the exact method and property names in the [revised PDF](https://github.com/MESW-LES-2627/les-project-group-8/blob/c597a305/output/pdf/iteration-3-design-patterns-assessment.pdf).
