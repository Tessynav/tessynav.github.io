# Tracking replay follow-up

This read-only investigation uses the same archived 125-route fixture. The branch-level results for v82 match v81, excluding runtime. There were no tracker changes in this pass.

The clean no-plan run produced zero wrong-road frames among the associated frames. It also produced 754 unassociated frames, 20 associated frames without axle support and 39 associated near-stationary steps. The stacked fixture accounted for 486 unassociated frames, six unsupported axle frames and 36 near-stationary steps.

The noisy-delay run uses 2 m coordinate perturbations, up to 9 degrees of heading perturbation, 5 m reported accuracy, and two held GPS fixes at 0.25-second intervals. Under this combined perturbation it produced 216 wrong-road frames and 3,125 unassociated frames. The junction path from OSM way 1074363147 to way 1074359246 accounted for 100 wrong-road frames in each of the station and split fixtures. Those counts are two replay occurrences of the same transition, rather than two distinct failures. No tested associated pose exceeded the harness's 1.5 m route-to-pose height disagreement threshold. This does not certify physical deck identity for unassociated poses.

The evidence localizes the main failure to observation-driven branch association and stacked-junction fallback behavior. It does not isolate noise from latency because they are combined in this fixture. The next tracking investigation should compare matched runs with noise-only and delay-only inputs for that transition and report both branch scores and free poses. Changes to bridge appearance are independent of these tracker failures.

An offline ablation kept the same routes and observations, with only the holdback and noise switches separated. Each scenario contained 23,709 frames.

| Inputs | Wrong-road frames | Unassociated frames | Unsupported axle frames | Near-stationary steps |
| --- | ---: | ---: | ---: | ---: |
| Clean | 0 | 754 | 20 | 39 |
| Noise only | 266 | 910 | 16 | 173 |
| Delay only | 0 | 2,911 | 10 | 33 |
| Noise and delay | 216 | 3,125 | 5 | 216 |

In this fixture noise drives wrong-branch selections and delay mainly increases association loss. Lower wrong-road and axle counts in the combined run do not imply a fix because those counters apply only while the pose is associated. No code from the ablation is enabled in the application.
