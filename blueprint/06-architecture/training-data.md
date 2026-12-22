---
title: Training data
version: 1
changeability: hard
key: true
ongoing: true
for: [ml]
depends_on: [02-discovery/technical-feasibility, 06-architecture/database-design, 06-architecture/personal-data]
feeds: [09-quality/model-evaluation, 11-production-operations/model-monitoring, 06-architecture/personal-data, 06-architecture/decision-records]
concerns: [privacy, risk, knowledge-transfer]
---

## What breaks

A model trained on data nobody can trace, has the right to use, or that leaked
into its test set looks good until it is retrained, challenged or used for real.

## Purpose

The data decides what the model learns, so it deserves the care of a schema.
Know where each dataset came from, what you may do with it, and which version
trained which model.

## Guidance

- Record each source: where it came from, how it was collected, the rights to
  train on it and to ship the result, and any restrictions.
- Give each dataset a schema or contract, and validate data against it before
  training.
- Split ==without leakage==: keep related records (same user, group or time
  period) on one side, and keep the evaluation set out of training and tuning.
- Version datasets and record which version trained each model, so any model
  can be rebuilt.
- Write a datasheet per dataset: purpose, contents, collection, labeling,
  known gaps and biases.
- Check label quality, and record who labeled and how disagreements were
  settled.
- If it holds personal data, follow 06-architecture/personal-data: collect
  less, and decide what a deletion request means for trained models.

## Risks

- Data with no right to train on, found after the model ships.
- Evaluation data leaked into training, giving scores real use never matches.
- A model nobody can retrain because its data version was not kept.
- Personal data copied into training sets outside the data inventory.

## Deliverables

- Sources with their rights, a schema and datasheet per dataset, versioned
  splits, and a record of which version trained which model.

## Done when

- Every dataset used in training has a recorded source and rights.
- No related records fall on both sides of the training and evaluation split.
- A trained model can be traced to its exact dataset version and rebuilt
  from it.

## From experience

<!-- Real incidents and near misses, promoted from projects' maps. Each project's agent records its own under From experience in its map step. -->
