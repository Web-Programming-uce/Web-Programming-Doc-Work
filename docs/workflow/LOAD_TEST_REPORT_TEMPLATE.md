# Load test report

Record date, commit, topology, OS, database, k6 version, target origin, script, command, exit code and summary JSON artifact.

| Metric | Threshold | Observed | Outcome |
| --- | --- | --- | --- |
| Failed HTTP requests | <1% | | |
| Catalog latency p95 | <500 ms | | |
| Search latency p95 | <800 ms | | |
| Replica share (each) | ≥30% | | |
| Attempt completion p95 | Configured limit | | |

Record unsupported endpoints, bottlenecks, findings, and differences from the intended topology. Link the summary JSON for each measured run.
