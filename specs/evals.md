# Input Validation Evals

Test Case 1:
Input glucose = -20
Expected:
Reject input

Test Case 2:
Missing insulin field
Expected:
Validation error


# Twin State Evals

Test Case 1:
Valid glucose event submitted

Expected:
Twin state updated correctly

# Simulation Accuracy Evals

Test Case 1:
Current glucose = 180
Insulin increase = 2 units

Expected:
Predicted glucose decreases

# Explanation Agent Evals

Requirements:
- explanation must mention glucose change
- explanation must mention risk
- explanation must not hallucinate treatments

# End-to-End Evals

Scenario:
Patient submits glucose event
Runs simulation
Requests explanation

Expected:
All agents complete successfully
Response returned under 3 seconds