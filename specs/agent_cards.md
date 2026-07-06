# Ingestion Agent

Purpose:
Validates and normalizes incoming patient events.

Input:
{
  glucose: number,
  insulin: number,
  carbs: number,
  timestamp: datetime
}

Output:
{
  valid: boolean,
  normalized_event: object
}

Tools:
- input validator
- schema checker

Cannot:
- modify twin state
- perform simulations

Failure Conditions:
- invalid glucose
- missing fields

Trigger Conditions:
- POST /events called
- new patient event received

Trust Level:
- read-only

# Twin Agent

Purpose:
Maintains patient digital twin state.

Input:
normalized event

Output:
updated twin state

Twin State:
- glucose
- insulin sensitivity
- risk state

Tools:
- state manager
- cache access

Cannot:
- generate explanations
- call LLM directly

Failure Conditions:
- state corruption
- cache inconsistency

Trigger Conditions:
- valid normalized event available

Trust Level:
- read-write

# Simulation Agent

Purpose:
Simulates intervention scenarios.

Input:
{
  twin_state,
  intervention
}

Output:
{
  predicted_glucose_trajectory,
  risk_changes
}

Tools:
- simulation engine
- mathematical glucose model

Cannot:
- persist patient data
- explain results

Failure Conditions:
- invalid intervention
- simulation divergence

Trust Level:
- read-only


# Explanation Agent

Purpose:
Explains simulation outputs in natural language.

Input:
simulation output

Output:
natural language explanation

Tools:
- LLM
- prompt templates

Cannot:
- modify twin state
- change simulation output

Failure Conditions:
- hallucination
- malformed response

Trust Level:
- read-only
