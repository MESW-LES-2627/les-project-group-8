# Link the code smells' status to the commits that fixed them

- **Who:** João Cerqueira.
- **Tools:** Claude Code (Claude Opus 5.6), Git and GitHub CLI.
- **Outcome:** The implementation status of §§6.1, 6.2, 6.3, 6.7 and 6.10 in [6-code-smells.md](../../../design/6-code-smells.md) links to the commits that fixed each smell. §6.7 also says how many methods the Pool has today and what is left of the smell.
- **Delegated:** Compare our code smells with the ones in another group's report, find the status paragraphs without a pinned link, trace the fixing commits, and write the new text.
- **What we decided ourselves, and why:** João chose to change only the implementation status. The evidence and the consequences describe the code when each smell was found, so they stay as they were.
- **Where it was wrong:** The AI first said that the Pool grew again after the Memberships were extracted. Counting the methods at each commit showed the opposite. It grew from 30 to 44 before the extraction, which brought it down to 40.
- **How we checked:** The methods were counted with Python's `ast` at each commit that touched `pools/models.py`. Each pinned link was checked against the file and the lines at its commit.
