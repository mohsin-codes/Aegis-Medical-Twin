# Scenario 1: User submits glucose event

Given:
A patient is using the dashboard

When:
The patient submits a glucose reading of 180 mg/dL
with insulin dose 4 units and meal carbs 60g

Then:
The system validates the input
And updates the patient twin state
And stores the event in Postgres

# Scenario 2: Predict glucose trajectory

Given:
Patient twin state is available

When:
User requests prediction

Then:
Simulation Agent predicts glucose for next 6 hours
And returns future glucose trajectory

# Scenario 3: Simulate insulin adjustment

Given:
Patient twin state is available

When:
User simulates insulin increase by 2 units

Then:
Simulation Agent runs intervention simulation
And predicts updated glucose trajectory
And returns risk changes

# Scenario 4: Explain recommendation

Given:
Simulation output exists

When:
User requests explanation

Then:
Explanation Agent generates natural language summary