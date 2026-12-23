# Separate disadvantages from trade-offs in the design patterns

- **Who:** João Cerqueira.
- **Tools:** Claude Code (Claude Opus 5.6), Git and GitHub CLI.
- **Outcome:** Each section of [5-design-patterns.md](../../../design/5-design-patterns.md) now keeps the real cost of its pattern under Disadvantages and the decisions that bought something under Trade-offs. The lists went from 41 items to 22, and from about 1,970 words to about 930.
- **Delegated:** Classify the 41 disadvantages, find the decision behind each one in the code and the ADRs, and write the shorter lists. Three AI reviewers read an earlier version of the lists, two of them in a discussion.
- **What we decided ourselves, and why:** João found that many disadvantages were solutions that the team had reached, such as database constraints as a second protection, the fakes, and the filter in SQL. He asked to leave those out or to present them as trade-offs. This replaced a longer list that came out of the AI discussion.
- **Where it was wrong:** The first version treated conscious decisions as defects, which João pointed out. The AI also planned to remove the item about `Outcome` and `Membership`, although the table of §5.7 pointed to it. The explanation moved to the pattern's description instead. It wrote that a Pool loaded in part cannot answer about what was not loaded, but it answers wrongly. An independent AI review found this and a heading in §5.4 that claimed too much for one field.
- **How we checked:** Every link was checked against the file and the lines at its commit. The facts of the kept items were read again in the code.
