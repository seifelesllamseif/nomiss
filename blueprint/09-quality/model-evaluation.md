---
title: Model evaluation
version: 1
changeability: moderate
ongoing: true
for: [ml]
depends_on: [06-architecture/training-data, 03-product-definition/acceptance-criteria]
feeds: [11-production-operations/model-monitoring, 06-architecture/training-data, 10-deployment/staged-rollout]
concerns: [risk, privacy]
---

## What breaks

A model judged only by its overall score on data it has seen ships failures
on the users and cases nobody measured.

## Purpose

Evaluation decides whether a model is better than what it replaces, and for
whom. Its numbers are only worth something if the data behind them was never
used to train or tune the model.

## Guidance

- Keep a held-out evaluation set ==never trained or tuned on==, versioned
  with the data (see 06-architecture/training-data), and refresh it when real
  inputs change.
- Pick the metrics from the product's cost of each kind of mistake, and agree
  the bar to ship before training.
- Report metrics per slice: groups of users, input kinds, languages, rare
  cases; an overall average hides the worst slice.
- Compare against a baseline: the current model and a simple method. Ship only
  what beats it on the slices that matter.
- Run the evaluation in the pipeline on every candidate, so a model is
  promoted on recorded numbers.
- Test inputs the model should refuse or handle with care, and check it does
  not repeat personal data it was trained on.
- Write a model card: intended use, uses it is not for, data, results per
  slice, and known limits.

## Risks

- Leakage between training and evaluation data that makes a weak model look
  good.
- A slice of users served badly while the overall number improves.
- Evaluation data that no longer looks like what users send.

## Deliverables

- A versioned evaluation set, an evaluation run in the pipeline, and a model
  card per shipped model.

## Done when

- The evaluation set is shown to share no records with training data.
- The shipped model's results per slice and against the baseline are recorded.
- A candidate that misses the agreed bar is blocked from release.

## From experience

<!-- Real incidents and near misses, promoted from projects' maps. Each project's agent records its own under From experience in its map step. -->
