---
title: Production operations and observability
nodes: [availability, service-levels, logs, metrics, error-tracking, model-monitoring, background-jobs, alerting, overload, on-call, incident-response, security-incidents, secret-rotation, backups-and-restore, cost]
---

## Purpose

Launch is the middle of a project, not the end. From the first real user on,
the software is a running system that fails in ways no test predicted, costs
money every hour and holds data someone would miss. This phase is everything
that keeps you knowing what it is doing and able to fix it.

It is also the phase most often skipped, because nothing forces it: a project
without monitoring ships exactly as fast as one with it. The difference shows up
weeks later, as a user reporting what your tools should have told you.

## How the nodes fit

- **See it**: availability against service levels, logs, metrics, error
  tracking, model monitoring, background jobs.
- **Get told**: alerting turns what you can see into what interrupts you, and
  on-call says who it interrupts.
- **Act**: overload, incident response, security incidents, secret rotation,
  backups and restore.
- **Pay for it**: cost.

Most nodes here are `ongoing`: you set them up once, then they keep running
after the node is done. Done means set up and proven to work, not finished.

## Feeds back to

Findings here are the main reason work flows backwards: an error pattern sends
work to implementation, a slow query to database design, an outage to
architecture, a cost spike to infrastructure.
