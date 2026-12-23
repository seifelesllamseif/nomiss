---
title: Checking AI answers
version: 1
changeability: moderate
ongoing: true
needs: [llm]
when: [users, money, client]
depends_on: [08-implementation/ai-features, 03-product-definition/acceptance-criteria]
feeds: [08-implementation/ai-features, 11-production-operations/alerting]
concerns: [risk, cost, privacy]
---

## What breaks

Without a way to tell good answers from bad, every change to a prompt or model
is a guess, and users find what got worse.

## Purpose

The same question can get a different answer each time, so the usual tests are
not enough. A set of real questions with a clear verdict shows whether a change
helped.

## Guidance

- Collect real questions and what a good answer to each must have. Start from
  answers that went wrong, and add each new one a user meets.
- ==Mark each answer pass or fail, with the reason.== A score on a scale drifts
  between people and over time.
- Run each question several times, and report how often it passes every time.
- Judge what was really done, such as the record saved, not what the model says
  it did.
- Keep two sets: what must never break again, and the hard ones it still fails.
- Check with plain code whatever code can check. Use a model as judge only for
  the rest.
- If a model judges, write its instructions from answers people marked, and
  compare it with people first, above all on the failures it lets through. Have
  it choose between two answers instead of scoring one, and check it does not
  favour the longer one or its own maker's model.
- Include what it must refuse, attempts to misuse it, and every language it
  serves.
- If it searches first, check the search by itself: did it find the right
  passage.
- Run the set before a new prompt, search, tool or model version goes live, and
  compare with the last run.
- After launch, have a person read a sample of real answers, within the privacy
  rules (see 06-architecture/personal-data). The set and the judge both age.

## Risks

- A judge that passes nearly everything and is believed.
- A set written from imagination that misses what users really ask.
- One lucky run taken as proof.

## Deliverables

- The question sets, how each answer is judged, the last results, and who reads
  the sample.

## Done when

- The set runs with one command, and its last run is recorded with the prompt
  and model version it tested.
- A prompt made worse on purpose fails the set.
- If a model judges, its verdicts were compared with people's on the same
  answers, and the result is written down.

## From experience

<!-- Real incidents and near misses, promoted from projects' maps. Each project's agent records its own under From experience in its map step. -->
