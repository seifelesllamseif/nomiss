---
title: Hardware certification
version: 1
changeability: hard
key: true
ongoing: true
for: [embedded]
when: [public, money]
depends_on: [06-architecture/technology-selection, 06-architecture/device-security]
feeds: [06-architecture/system-design, 10-deployment/launch-approval, 14-maintenance/security-patches]
concerns: [risk, cost, security, knowledge-transfer]
---

## What breaks

A device that lacks a required approval cannot be sold in that market, and
finding out late means redesigning hardware that is already built.

## Purpose

Most markets require approvals before a device can be sold: radio, electrical
safety, emissions, and more and more, security. They constrain the hardware,
so they belong in the design, not at the end.

## Guidance

- List ==the approvals each target market requires== before the hardware is
  final, including those for radio, batteries, safety and security.
- Prefer components and modules that are already approved where it shortens
  certification.
- Book testing early, and budget for a failed test and a retest.
- Keep the technical file for each market: test reports, declarations, labels,
  and what the device ships with.
- Know which hardware, firmware and radio changes require re-certification, and
  check every change against it.
- Meet the security obligations of each market, including how vulnerabilities
  are reported, fixed and disclosed, for as long as you must support the device.

## Risks

- A failed test late enough to change the board or the enclosure.
- A small hardware change shipped without the re-certification it needed.
- A missing technical file when a regulator or retailer asks for it.

## Deliverables

- A list of approvals per market with status, the technical file for each, and
  a written rule for which changes need re-certification.

## Done when

- Every target market has its required approvals, and the evidence is filed.
- The last hardware and firmware change was checked against the
  re-certification rule.
- A vulnerability report has a known path to a fix and a disclosure.

## From experience

<!-- Real incidents and near misses, promoted from projects' maps. Each project's agent records its own under From experience in its map step. -->
