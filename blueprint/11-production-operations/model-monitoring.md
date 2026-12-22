---
title: Model monitoring
version: 1
changeability: moderate
ongoing: true
for: [ml]
when: [users, critical]
depends_on: [09-quality/model-evaluation, 06-architecture/training-data, 11-production-operations/metrics, 11-production-operations/logs]
feeds: [06-architecture/training-data, 09-quality/model-evaluation, 11-production-operations/alerting, 10-deployment/rollback]
concerns: [risk, privacy]
---

## What breaks

A model serving without monitoring keeps returning confident answers while the
world it was trained on drifts away, and nothing errors to say so.

## Purpose

Models fail quietly: the code runs, the outputs just get worse. Monitoring
watches the inputs, the outputs and the real outcomes, so a decline is caught
and acted on.

## Guidance

- Watch input data quality: missing values, out-of-range values, new
  categories, and drift from the training data.
- Watch the distribution of predictions and confidence, and alert on sudden
  shifts.
- Compare predictions with real outcomes when they arrive, sliced the way the
  model was evaluated (see 09-quality/model-evaluation).
- Check for training and serving skew: features computed the same way in both,
  from the same versions.
- Log which model version made each prediction, and keep what is logged within
  the personal data rules (see 06-architecture/personal-data).
- Write ==a rule for when to retrain or roll back== a model, and keep the
  previous model ready to serve.

## Risks

- Drift noticed only when a user or a business number complains.
- Outcomes that arrive too late or never, so real accuracy is unknown.
- Retraining on data the model itself shaped, which hides the decline.

## Deliverables

- Monitors on input quality, prediction distribution and outcomes, a logged
  model version per prediction, and a written retrain and rollback rule.

## Done when

- Feeding shifted inputs raises an alert.
- Any prediction can be traced to the model version that made it.
- Rolling back to the previous model has been done once.

## From experience

<!-- Real incidents and near misses, promoted from projects' maps. Each project's agent records its own under From experience in its map step. -->
