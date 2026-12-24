Analyze why our flopped YouTube Short(s) underperformed compared to viral 3D medical/human-body/science Shorts from top channels (@ZackDFilms, @theanatomylab, @NucleusMedicalMedia, @SmartDoctor1, @medicalanimationmedia, @ZeckFelms, @HisYTStory, @InsiderScience), and extract concrete improvements so future runs break out.

Our Flopped / Low-Retention Shorts:
{{flops}}

Our Channel Top Performers (for contrast):
{{winners}}

Top Viral Shorts & Channels Found Across YouTube Corpus ({{corpusCount}} Shorts scanned across {{channelCount}} channels):
{{viralCorpus}}

Current Channel Lessons:
{{lessons}}

Return JSON with:
1. `diagnosis`: sharp 2-3 sentence root-cause audit explaining WHY our Shorts stalled (comparing 0-2s hook, 3D visual cutaway clarity, payoff speed, script ending, follower conversion, and plain-English title vs. these viral channels).
2. `newLessons`: 2 concise, non-duplicate rules (max 40 words each) for `data/lessons.json`.
3. `viralUpgrades`: `{ topicRule, hookRule, scriptPacingRule, visualRule, titlePackagingRule }` — sharp rules injected directly into every future video run.
4. `hookPatterns`: 4-6 high-converting `Contrast` / `Shock-number` / `Myth` spoken hook sentences (8-14 spoken words, ZERO `[placeholder]` brackets, modeled on top viral human-body explainers).
5. `recommendedChannels`: top 5-10 discovered handles from the corpus best matching high-view 3D medical/anatomy/body/science Shorts (`{ handle, why }`).
