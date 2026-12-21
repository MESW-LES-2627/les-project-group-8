# Grill the rule for short summaries that point

- **Who:** Alef Keuffer.
- **Tools:** Claude Code (Claude Opus 5.5), `grill-with-docs` skill, `gh`, git.
- **Outcome:** The [short summaries grilling record](../../../assets/iterations/4/grilling-short-summaries.md): every `## Summary` becomes 1 to 4 bullets of at most 50 words, each linking to information and saying what it explains.
- **Delegated:** Found which "summaries" Alef meant (the `## Summary` rule in `docs/writing.md` and `scripts/summaries.py` on `staging`), measured the 8 checked summaries (49 to 174 words), ran two rounds of questions with recommended answers, and wrote the record.
- **What we decided ourselves, and why:** Alef asked for bullet points that point to information instead of repeating it, rather than the AI's 1–2 sentence proposal, "to help the graders". He also chose a word cap over a sentence count.
- **Where it was wrong:** The AI's first round proposed a sentence count with a sentence-ending heuristic and a summary that states the answer; Alef replaced both with pointing bullets and a word cap, recorded in the same [grilling record](../../../assets/iterations/4/grilling-short-summaries.md).
- **How we checked:** Alef answered every question and confirmed the summary of decisions.
