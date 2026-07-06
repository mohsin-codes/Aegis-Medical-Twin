Problem

Doctors/patients cannot easily predict short-term glucose changes after meals or insulin.

Goal

Build AI multi-agent system that predicts glucose changes and simulates interventions.

Success Criteria

System should:
- ingest glucose events
- maintain twin state
- predict next 6 hours
- simulate insulin change
- explain recommendation

Users

Primary user: Diabetes patient
Secondary user: Doctor reviewing patient trends

Inputs

- current glucose reading
- insulin dose
- meal carbohydrates
- timestamp

Outputs

- predicted glucose for next 6 hours
- hypo/hyperglycemia risk
- intervention simulation result
- explanation in natural language

Constraints

- system does not diagnose disease
- system does not autonomously administer insulin
- all recommendations require human approval
- MVP uses simulated data only