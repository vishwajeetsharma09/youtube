Analyze why our flopped YouTube Short(s) underperformed compared to viral tactile 3D tech/physics Shorts from similar channels, and extract concrete improvements so future runs stop failing.

Our Flopped / Low-Retention Shorts:
{{flops}}

Our Channel Top Performers (for contrast):
{{winners}}

Top Viral Shorts & Channels Found Across YouTube Corpus ({{corpusCount}} Shorts scanned across {{channelCount}} channels):
{{viralCorpus}}

Current Channel Lessons:
{{lessons}}

Return JSON with:
1. `diagnosis`: sharp 2-3 sentence root-cause audit explaining WHY our Shorts stalled (comparing 0-2s hook, visual contrast, payoff speed, script ending, and title vs. these viral explainers).
2. `newLessons`: 2 concise, non-duplicate rules (max 40 words each) for `data/lessons.json`.
3. `viralUpgrades`: `{ topicRule, hookRule, scriptPacingRule, visualRule, titlePackagingRule }` — sharp rules injected directly into every future video run.
4. `hookPatterns`: 4-6 high-converting `Contrast` / `Shock-number` / `Myth` hook templates (under 15 spoken words, modeled on winners — NO generic usage-stat trivia).
5. `recommendedChannels`: top 5-10 discovered handles from the corpus best matching our tactile 3D tech/physics Shorts format (`{ handle, why }`).
