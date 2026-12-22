# ZULU AI 25-task quality scorecard

The scorecard contains 25 repeatable prompts across chat (7), research (6), code (6) and documents (6).

## Validate fixtures

`npm run scorecard:validate`

This checks the scorecard structure only. It does not call a model or claim model quality.

## Live evaluation

A live run sends prompts to configured AI providers and may incur usage. Only an adult account owner may approve and run it. After approval, record:
- exact provider and model IDs
- date and environment
- passed / failed task IDs and reasons
- pass rate
- median and p95 latency
- estimated reserved cost and provider-reported usage
- fallback events and any missing usage metadata

Do not store private user documents or provider secrets in scorecard results. Re-run after provider/model routing changes and major chat, research, code or document-engine changes.
