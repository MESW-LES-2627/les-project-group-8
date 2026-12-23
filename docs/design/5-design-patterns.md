# 5. Design patterns

[5.1. Strategy](#51-strategy--validating-a-picks-answer-by-the-bets-answer-type) · [5.2. State](#52-state--what-a-pool-and-a-bet-allow-in-each-phase) · [5.3. Dependency Injection](#53-dependency-injection--choosing-each-services-collaborators-in-one-place) · [5.4. Layered Architecture](#54-layered-architecture--separating-business-rules-from-http-and-storage) · [5.5. Aggregates](#55-aggregates--deciding-which-objects-must-change-together) · [5.6. Repositories](#56-repositories--keeping-the-database-behind-collections-of-aggregates) · [5.7. Value Objects](#57-value-objects--describing-answers-results-and-references-without-identity) · [5.8. Entities](#58-entities--what-makes-a-user-pool-bet-or-pick-the-same-thing) · [5.9. Gateway](#59-gateway--one-door-from-the-page-server-to-flask) · [5.10. Side-Effect-Free Functions](#510-side-effect-free-functions--the-pool-decides-the-repository-writes)

Each section describes the pattern at the commit cited there. A short History
note says how the pattern began.

## 5.1. Strategy — validating a Pick's answer by the Bet's answer type

The code below is [`4fb809b`](https://github.com/MESW-LES-2627/les-project-group-8/tree/4fb809b463be10fb17bd3319beeb19ab9fc86d2b) (22 December 2026).

### Problem in context

**History.** [Scenario 2](4-change-scenarios.md#42-scenario-2--supporting-open-ended-bets-alongside-multiple-choice-bets-iteration-2)
(20 November 2026) chose Strategy to validate the answers of open-ended Bets
next to multiple-choice ones. The first version lived in the `picks` module
and `PickService` chose it. The Data Class refactoring of
[§6.2](6-code-smells.md#62-data-class--pool-bet-and-leaderboardentry) moved it
into the Bet, and later the Resolution (US33) and the Bet's Outcomes joined it.

Every Bet has an answer type, `choice` or `text`, and the type changes the
rules at three moments.

| Moment | Choice | Text |
| :- | :- | :- |
| The Creator creates or edits the Bet (US28, US50) | 2 to 10 unique Outcomes, and a presentation (radio by default) | No Outcomes and no presentation |
| A Member submits a Pick | One of the Bet's Outcomes | Trimmed text of 1 to 500 characters |
| The Decider resolves the Bet | The winning Outcome | A judgement of every text Pick |

Around these sit the rules every Bet shares, about who may act and in which phase
([`Pool.pickable_bet`](https://github.com/MESW-LES-2627/les-project-group-8/blob/4fb809b463be10fb17bd3319beeb19ab9fc86d2b/backend/pools/models.py#L601-L610),
[`Pool.resolve`](https://github.com/MESW-LES-2627/les-project-group-8/blob/4fb809b463be10fb17bd3319beeb19ab9fc86d2b/backend/pools/models.py#L622-L637)).
Written as branches on the type, the six type rules would sit inside the
Pool's methods, mixed with the shared ones, in a class that is already large
([§6.7](6-code-smells.md#67-large-class--pool-handles-lifecycle-bets-membership-and-join-requests)).
Adding another answer type would then require changing the same methods that
enforce the shared rules.

### The pattern: selection and implementation

**Pattern and rationale.** We use [Strategy](https://refactoring.guru/design-patterns/strategy).
Each answer type is one interchangeable family of rules behind the same
interface. The Pool runs the shared rules and then asks the Bet, which
delegates to its strategy. Neither
[`Pool.answer`](https://github.com/MESW-LES-2627/les-project-group-8/blob/4fb809b463be10fb17bd3319beeb19ab9fc86d2b/backend/pools/models.py#L597-L599)
nor [`Pool.resolve`](https://github.com/MESW-LES-2627/les-project-group-8/blob/4fb809b463be10fb17bd3319beeb19ab9fc86d2b/backend/pools/models.py#L622-L637)
needs to know which answer type the Bet has. `AnswerStrategy` is an abstract base class, Python's way to state the
contract.

The strategy is chosen in two places. A Bet read from the database gets it
from the repository (`_to_bet`). A Bet that does not exist yet has no strategy to
ask, and one that changes to another type needs the strategy of that type, so
[`new_bet`](https://github.com/MESW-LES-2627/les-project-group-8/blob/4fb809b463be10fb17bd3319beeb19ab9fc86d2b/backend/pools/models.py#L698-L701)
and [`Bet.changes_from`](https://github.com/MESW-LES-2627/les-project-group-8/blob/4fb809b463be10fb17bd3319beeb19ab9fc86d2b/backend/pools/models.py#L277-L290)
look it up. An edit within the same type asks the Bet's own strategy.

A text Resolution must judge every text Pick, and Picks belong to another
module. The service passes a function, `pick_ids`, that only the text
strategy calls, after the fields are valid
([`ResolutionService.resolve_bet`](https://github.com/MESW-LES-2627/les-project-group-8/blob/4fb809b463be10fb17bd3319beeb19ab9fc86d2b/backend/resolutions/service.py#L17-L24)).

**Mapping to the implementation.**

| Pattern role | Concrete implementation | Explanation |
| --- | --- | --- |
| Strategy | [`AnswerStrategy`](https://github.com/MESW-LES-2627/les-project-group-8/blob/4fb809b463be10fb17bd3319beeb19ab9fc86d2b/backend/pools/answers.py#L110-L138) | `parse_shape`, `parse_shape_changes`, `parse_answer` and `parse_resolution`. Each returns typed values or raises `ValidationError`. |
| ConcreteStrategy | [`ChoiceAnswerStrategy`](https://github.com/MESW-LES-2627/les-project-group-8/blob/4fb809b463be10fb17bd3319beeb19ab9fc86d2b/backend/pools/answers.py#L141-L172) | Checks the Outcomes and presentation. `outcome_id` and `winning_outcome_id` must be one of the Bet's Outcomes. |
| ConcreteStrategy | [`TextAnswerStrategy`](https://github.com/MESW-LES-2627/les-project-group-8/blob/4fb809b463be10fb17bd3319beeb19ab9fc86d2b/backend/pools/answers.py#L175-L210) | Refuses Outcomes and presentation and trims `answer_text`. `judgements` must cover exactly the ids `pick_ids()` returns. |
| Context | [`Bet`](https://github.com/MESW-LES-2627/les-project-group-8/blob/4fb809b463be10fb17bd3319beeb19ab9fc86d2b/backend/pools/models.py#L257-L306), with the field `answer_strategy` and the methods `parse_answer`, `changes_from` and `resolve` | Delegates to its strategy and reads `answer_type` from it. |
| Clients that choose | [`_to_bet`](https://github.com/MESW-LES-2627/les-project-group-8/blob/4fb809b463be10fb17bd3319beeb19ab9fc86d2b/backend/pools/repository.py#L515-L529), `new_bet` and `Bet.changes_from`, through [`answer_strategy_for`](https://github.com/MESW-LES-2627/les-project-group-8/blob/4fb809b463be10fb17bd3319beeb19ab9fc86d2b/backend/pools/answers.py#L213-L228) | Look the strategy up by answer type. `_STRATEGIES` fails at startup if a type has none. |
| Code that uses | [`Pool.answer`](https://github.com/MESW-LES-2627/les-project-group-8/blob/4fb809b463be10fb17bd3319beeb19ab9fc86d2b/backend/pools/models.py#L597-L599), [`Pool.resolve`](https://github.com/MESW-LES-2627/les-project-group-8/blob/4fb809b463be10fb17bd3319beeb19ab9fc86d2b/backend/pools/models.py#L622-L637) | Run the shared rules, then ask the Bet. |

**Illustration:**

![Class diagram of the Strategy in the pools module. The repository chooses the strategy of a stored Bet and the Pool the strategy of a new Bet, both through answer_strategy_for. The Pool asks the Bet, and the Bet delegates to its AnswerStrategy, which ChoiceAnswerStrategy and TextAnswerStrategy extend.](../diagrams/3/answer-strategy.svg)

*Strategy in the `pools` module. The repository chooses the strategy
of a stored Bet, the Pool the strategy of a new one, and the Bet looks up another
when an edit changes its type. The Pool's checks only use the Bet.*
[PlantUML source](../diagrams/3/answer-strategy.puml)

### Consequences and alternatives

**Advantages.**

- *What each type accepts is checked in one class*, for its Outcomes, its answers
  and its Resolutions. A new type adds an `AnswerType` value and one subclass,
  and the Pool's methods do not change.
- *Shared rules change independently.* When US45 introduced early closing
  ([`feb47a5`](https://github.com/MESW-LES-2627/les-project-group-8/commit/feb47a5dc7b7cc5015daf32448cbe4d8f2519ae0),
  [`Pool.close_picking`](https://github.com/MESW-LES-2627/les-project-group-8/blob/4fb809b463be10fb17bd3319beeb19ab9fc86d2b/backend/pools/models.py#L494-L504)),
  the Pool changed when it accepted Picks. Neither answer strategy changed,
  since closing early did not affect what made an answer valid.
- *The rules always match the Bet.* A stored Bet gets its strategy from the
  repository, and `Bet` has no default strategy to fall back on.

**Disadvantages.**

- *Indirection.* `Pool.answer` does not show what a valid answer is, so a reader
  follows the Bet into `answers.py`.
- *Two places choose.* The repository for stored Bets, and `new_bet` and
  `Bet.changes_from` for a type that no Bet holds yet. Both use the same registry,
  so they cannot disagree.
- *The strategy doubles as the Bet's type.* `Bet.answer_type` is read from it,
  so it also plays the type role of a Type Object. We keep it because it is one
  source of truth, so a Bet's type and its rules cannot disagree, and changing
  the type (US50) is changing the strategy.
- *Storage and JSON still branch on the type*
  ([`_to_resolution`](https://github.com/MESW-LES-2627/les-project-group-8/blob/4fb809b463be10fb17bd3319beeb19ab9fc86d2b/backend/pools/repository.py#L532-L537),
  [`_answer_columns`](https://github.com/MESW-LES-2627/les-project-group-8/blob/4fb809b463be10fb17bd3319beeb19ab9fc86d2b/backend/picks/repository.py#L150-L158),
  [`_resolution_to_json`](https://github.com/MESW-LES-2627/les-project-group-8/blob/4fb809b463be10fb17bd3319beeb19ab9fc86d2b/backend/pools/serializers.py#L132-L137)).
  We keep the strategy to the domain, since one that knew columns or JSON would tie
  it to the schema and to HTTP
  ([§5.4](#54-layered-architecture--separating-business-rules-from-http-and-storage)).
  Whether a Pick is correct is not a strategy rule either. Each Resolution
  value object judges a Pick from its own data
  ([§6.5](6-code-smells.md#65-feature-envy--scoring-knows-how-a-resolution-determines-correctness)).

**Alternatives.**

- *A conditional on the answer type in the Pool.* Shortest with two types, but
  the six type rules would sit in the Pool's methods next to the shared rules.
- *The caller chooses the strategy* (our first version, in `PickService`).
  Same classes, but every service that uses a strategy must also know which
  one, and the Bet stays plain data.
- *A subclass of Bet per type* (`ChoiceBet`, `TextBet`). The repository
  would still choose one per row, a Bet not created yet would still need a
  lookup by type, and with the layers kept apart storage and JSON would still
  branch. Subclasses would move only what the strategy already holds.

## 5.2. State — what a Pool and a Bet allow in each phase

The code below is [`244c8be`](https://github.com/MESW-LES-2627/les-project-group-8/tree/244c8be3777215adf7b1e1c613ad072580464df6) (21 December 2026).

### Problem in context

**History.** The pattern was introduced on 29 November 2026
([`a50632e`](https://github.com/MESW-LES-2627/les-project-group-8/commit/a50632ef3e5682a68f1f51fd55f992b483b4307c)) to replace the
phase checks that each service made, with the phases of
[ADR 0009](../adr/0009-picks-lock-and-reveal-apart-from-the-deadline.md) ahead.
US46 later added the Locked phase and US54 the Resolved one. US48 moved Pick
visibility out, because it stopped being a phase of the Pool.

What a Pool allows depends on where it is in time, and what a Bet allows
depends on whether it has its Resolution.

| Action | Open | Locked | Closed | Resolved |
| :- | :- | :- | :- | :- |
| Add a Bet, change its Outcomes or answer type | yes | no | no | no |
| Make or withdraw a Pick, request to join | yes | no | no | no |
| Move the deadline or the Pick lock | yes | yes | no | no |
| Close picking now (US45) | yes, and clears a planned lock | yes | no | no |
| Pool permits resolution | no | no | yes | yes¹ |
| Bets awaiting Resolution (US54) | 0 | 0 | unresolved count | 0 |

¹ Every Bet in a Resolved Pool already has a Resolution, so its own state refuses another.

A Bet adds its own rule. An unresolved Bet takes Picks and its Resolution, and
a resolved one refuses both and can no longer be deleted. Written as branches on
the deadline and the lock, every action would repeat the phase test, and every
new phase would edit every action.

### The pattern: selection and implementation

**Pattern and rationale.** We use [State](https://refactoring.guru/design-patterns/state).
Each phase is a class behind one interface, and the Pool asks its current
state before or instead of doing the work itself. The state is never stored.
[`pool_state_at`](https://github.com/MESW-LES-2627/les-project-group-8/blob/244c8be3777215adf7b1e1c613ad072580464df6/backend/pools/states.py#L257-L265)
is the one rule that derives it from the clock, the deadline and the lock, so
the Pool and the Pool list cannot disagree. Most operations are checks, where
the phase decides whether the action goes on and with which error. Two
operations compute something different in each phase,
[`close_picking`](https://github.com/MESW-LES-2627/les-project-group-8/blob/244c8be3777215adf7b1e1c613ad072580464df6/backend/pools/states.py#L111-L115)
and [`awaiting_resolution_count`](https://github.com/MESW-LES-2627/les-project-group-8/blob/244c8be3777215adf7b1e1c613ad072580464df6/backend/pools/states.py#L117-L118).
`PoolState` and `BetState` are abstract base classes, Python's way to state the contract.

**Mapping to the implementation.**

| Pattern role | Concrete implementation | Explanation |
| --- | --- | --- |
| State | [`PoolState`](https://github.com/MESW-LES-2627/les-project-group-8/blob/244c8be3777215adf7b1e1c613ad072580464df6/backend/pools/states.py#L34-L81) | `status`, `close_picking`, `awaiting_resolution_count` and nine `require_*` checks. |
| ConcreteState | [`OpenPoolState`](https://github.com/MESW-LES-2627/les-project-group-8/blob/244c8be3777215adf7b1e1c613ad072580464df6/backend/pools/states.py#L84-L121), [`LockedPoolState`](https://github.com/MESW-LES-2627/les-project-group-8/blob/244c8be3777215adf7b1e1c613ad072580464df6/backend/pools/states.py#L124-L160), [`ClosedPoolState`](https://github.com/MESW-LES-2627/les-project-group-8/blob/244c8be3777215adf7b1e1c613ad072580464df6/backend/pools/states.py#L163-L197), [`ResolvedPoolState`](https://github.com/MESW-LES-2627/les-project-group-8/blob/244c8be3777215adf7b1e1c613ad072580464df6/backend/pools/states.py#L200-L203) | One class per phase. A Resolved Pool is a Closed one with every Bet resolved, so it only changes `status`. |
| State | [`BetState`](https://github.com/MESW-LES-2627/les-project-group-8/blob/244c8be3777215adf7b1e1c613ad072580464df6/backend/pools/states.py#L206-L220) | Picks, their withdrawal, the Resolution and deletion. |
| ConcreteState | [`UnresolvedBetState`](https://github.com/MESW-LES-2627/les-project-group-8/blob/244c8be3777215adf7b1e1c613ad072580464df6/backend/pools/states.py#L223-L233), [`ResolvedBetState`](https://github.com/MESW-LES-2627/les-project-group-8/blob/244c8be3777215adf7b1e1c613ad072580464df6/backend/pools/states.py#L236-L246) | Allows, or refuses, all four. |
| Context | [`Pool.state`](https://github.com/MESW-LES-2627/les-project-group-8/blob/244c8be3777215adf7b1e1c613ad072580464df6/backend/pools/models.py#L292-L296), [`PoolListItem.state`](https://github.com/MESW-LES-2627/les-project-group-8/blob/244c8be3777215adf7b1e1c613ad072580464df6/backend/pools/listing.py#L42-L49) | Both call `pool_state_at`. The list item answers "every Bet resolved?" from its counts. |
| Context | [`Bet.state`](https://github.com/MESW-LES-2627/les-project-group-8/blob/244c8be3777215adf7b1e1c613ad072580464df6/backend/pools/models.py#L216-L218) | Derived from `resolution`. |
| Code that uses | [`Pool.close_picking`](https://github.com/MESW-LES-2627/les-project-group-8/blob/244c8be3777215adf7b1e1c613ad072580464df6/backend/pools/models.py#L411-L418), [`Pool.pickable_bet`](https://github.com/MESW-LES-2627/les-project-group-8/blob/244c8be3777215adf7b1e1c613ad072580464df6/backend/pools/models.py#L546-L555), [`Pool.resolve`](https://github.com/MESW-LES-2627/les-project-group-8/blob/244c8be3777215adf7b1e1c613ad072580464df6/backend/pools/models.py#L567-L582) and the other actions | Run the identity checks, then ask the state. |

**Illustration:**

![Class diagram of the State in the pools module. Pool and PoolListItem derive their PoolState through pool_state_at, which returns the Open, Locked, Closed or Resolved state. PoolState declares close_picking, awaiting_resolution_count and nine require checks. Bet derives its BetState from its Resolution.](../diagrams/3/pool-bet-state.svg)

*State in the `pools` module. One function derives the Pool's phase for the
Pool and for the Pool list, and the Bet derives its own from its Resolution.*
[PlantUML source](../diagrams/3/pool-bet-state.puml)

### Consequences and alternatives

**Advantages.**

- *A new phase leaves the actions unchanged.* US46 added the Locked phase as
  one class and two lines in the derivation
  ([`2775f5b`](https://github.com/MESW-LES-2627/les-project-group-8/commit/2775f5b0d16ad581add746c6454548da13cb0971)).
  `add_bet`, `answer` and `request_join` refuse in it without being edited.
- *The phase cannot go stale.* It is derived on every call, so no job moves a
  Pool to Closed at its deadline, and closing early (US45) only moves the
  deadline.
- *One place per phase*, with the errors it returns.

**Disadvantages.**

- *Mostly checks.* Nine of the eleven operations only allow or refuse, and the
  work stays in the Pool, the same in every phase that allows it. A table from
  phase and action to error would hold those nine. The classes earn their
  place where the phase changes the result, in `close_picking` and the count.
- *A new action edits every state.* Join requests added `require_join` to the
  interface and to each phase
  ([`e84297e`](https://github.com/MESW-LES-2627/les-project-group-8/commit/e84297e710221708e20f71795a305be90e2506c3)).
- *The order of the checks stays in the actions.* `Pool.resolve` asks the
  Bet's state before the Pool's, which decides the error when both refuse.
- *Not everything in time is a phase.* Pick visibility (US48) depends on a
  setting of each Pool and on each Bet's deadline, so it stays in
  `Pool.bet_revealed`. The scores module also tests the deadline itself.

**Alternatives.**

- *A conditional on the deadline in each action*, the code before this
  pattern. Shortest with two phases, but every new phase edits every action.
- *A stored state that transitions*, the usual form of the pattern. A stored
  state would need a scheduled update or a check whenever the Pool is
  accessed. A late update could leave the stored phase inconsistent with the
  deadline.
- *A table of refusals.* Less code for the checks, but `close_picking` and
  the count are behaviour, not entries, and they would go back to branches.

## 5.3. Dependency Injection — choosing each service's collaborators in one place

The code below is [`c0b733f`](https://github.com/MESW-LES-2627/les-project-group-8/tree/c0b733f7f07cbe90d035531cc9bd3b1cded3981b) (`staging`, 21 December 2026).

Sources:

1. Martin Fowler, [Inversion of Control Containers and the Dependency Injection pattern](https://martinfowler.com/articles/injection.html), 23 January 2004: sections "Forms of Dependency Injection" and "Separating Configuration from Use".
2. Mark Seemann, [Composition Root](https://blog.ploeh.dk/2011/07/28/CompositionRoot/), 28 July 2011.
3. Mark Seemann, [Pure DI](https://blog.ploeh.dk/2014/06/10/pure-di/), 10 June 2014.
4. Mark Seemann, [Service Locator is an Anti-Pattern](https://blog.ploeh.dk/2010/02/03/ServiceLocatorisanAnti-Pattern/), 3 February 2010.
5. Flask documentation, [Application Factories](https://flask.palletsprojects.com/en/stable/patterns/appfactories/).

### Problem in context

**History.** The pattern came with
[`b704aaf`](https://github.com/MESW-LES-2627/les-project-group-8/commit/b704aaf7df7d4d77984f69097ca06bcfc2af2008) (#11, 21 October 2026).
The clock joined in [`0a00d85`](https://github.com/MESW-LES-2627/les-project-group-8/commit/0a00d85b92a940f7a445c2c98d45cdc649957d08)
(7 December), and the move to Postgres
([ADR 0012](../adr/0012-flask-reaches-postgres-directly.md)) replaced the
repositories and their wiring in `create_app` without changing the services'
behaviour.

Before `b704aaf`, each endpoint chose its own storage
([`list_pools`](https://github.com/MESW-LES-2627/les-project-group-8/blob/e6208c93a0ba26a3653ac81ee282666d9c58055c/backend/app.py#L162-L176), [`create_pool`](https://github.com/MESW-LES-2627/les-project-group-8/blob/e6208c93a0ba26a3653ac81ee282666d9c58055c/backend/app.py#L186-L220)). It used a
store the tests had set on the app, else Supabase when its variables were set,
else a module-level [in-memory store](https://github.com/MESW-LES-2627/les-project-group-8/blob/e6208c93a0ba26a3653ac81ee282666d9c58055c/backend/app.py#L151). A deployment that missed a
variable kept running and lost every Pool on restart, each new endpoint would
repeat the three branches, and the test double lived in production code. The
Pool later had the same flaw with time.
[`Pool.is_past_deadline`](https://github.com/MESW-LES-2627/les-project-group-8/blob/232377afd8229e2fc095c6ec842c3baa9a766341/backend/pools/models.py#L149-L150) read the system clock,
so the [US15 test](https://github.com/MESW-LES-2627/les-project-group-8/blob/232377afd8229e2fc095c6ec842c3baa9a766341/backend/tests/acceptance/test_us15_reveal_picks.py#L30-L35)
patched `pools.models.datetime` to check Pick visibility exactly at the deadline.

The services need collaborators whose implementation depends on where the code
runs.

| Collaborator | In production | In the tests |
| --- | --- | --- |
| Storage of Users, Pools and Picks | Postgres repositories, one transaction per request | in-memory fakes |
| Access-token check | Supabase's published keys | one test key |
| The current time | the system clock | a time the test sets |

The problem is to choose each implementation once, where the app is
assembled, so that a missing configuration fails at start-up and the code that
uses a collaborator never knows which one it got.

### The pattern: selection and implementation

**Pattern and rationale.** We use Dependency Injection. A separate assembler
gives each object the implementations it depends on, so configuring the
services is apart from using them [1]. The assembler is a Composition Root,
one place at the entry point where the object graph is composed [2], written
by hand without a container, which Seemann calls Pure DI [3].
[`create_app`](https://github.com/MESW-LES-2627/les-project-group-8/blob/c0b733f7f07cbe90d035531cc9bd3b1cded3981b/backend/app.py#L31-L71), the function Gunicorn calls, takes the
parts it is given or builds the production ones
([lines 44–51](https://github.com/MESW-LES-2627/les-project-group-8/blob/c0b733f7f07cbe90d035531cc9bd3b1cded3981b/backend/app.py#L44-L51)), then builds the services, guards and
Blueprints and hands each its collaborators ([lines 53–69](https://github.com/MESW-LES-2627/les-project-group-8/blob/c0b733f7f07cbe90d035531cc9bd3b1cded3981b/backend/app.py#L53-L69)).
In the running backend it is the only module that imports a concrete
repository, and the only caller of the two functions that read the environment.
That is configuration, done once. Use happens in the services, routes and
guards, which call `self._repository` or `self._clock()` without knowing what
they hold. The clock stops before the domain. The services read it and pass the
instant to the Pool, as [`PickService.save_pick`](https://github.com/MESW-LES-2627/les-project-group-8/blob/c0b733f7f07cbe90d035531cc9bd3b1cded3981b/backend/picks/service.py#L134-L135)
does with [`Pool.answer`](https://github.com/MESW-LES-2627/les-project-group-8/blob/c0b733f7f07cbe90d035531cc9bd3b1cded3981b/backend/pools/models.py#L575-L577), so the Pool holds no
clock and judges its rules against the time it receives. In Python the
repositories share an implicit interface, so a fake fits by having the methods
the service calls.

**Mapping to the implementation.**

| Role | Concrete implementation | Explanation |
| --- | --- | --- |
| Composition Root [1], [2] | [`create_app`](https://github.com/MESW-LES-2627/les-project-group-8/blob/c0b733f7f07cbe90d035531cc9bd3b1cded3981b/backend/app.py#L31-L71) | Builds the graph by hand [3]. The tests call it with other parts ([`client` fixture](https://github.com/MESW-LES-2627/les-project-group-8/blob/c0b733f7f07cbe90d035531cc9bd3b1cded3981b/backend/tests/conftest.py#L33-L43)), which Flask's application factory is meant for [5]. |
| Constructor Injection [1] | [`UserService`](https://github.com/MESW-LES-2627/les-project-group-8/blob/c0b733f7f07cbe90d035531cc9bd3b1cded3981b/backend/users/service.py#L14-L15), [`PoolService`](https://github.com/MESW-LES-2627/les-project-group-8/blob/c0b733f7f07cbe90d035531cc9bd3b1cded3981b/backend/pools/service.py#L25-L27), [`PickService`](https://github.com/MESW-LES-2627/les-project-group-8/blob/c0b733f7f07cbe90d035531cc9bd3b1cded3981b/backend/picks/service.py#L17-L20), [`ResolutionService`](https://github.com/MESW-LES-2627/les-project-group-8/blob/c0b733f7f07cbe90d035531cc9bd3b1cded3981b/backend/resolutions/service.py#L12-L15), [`ScoreService`](https://github.com/MESW-LES-2627/les-project-group-8/blob/c0b733f7f07cbe90d035531cc9bd3b1cded3981b/backend/scores/service.py#L16-L20) | Each receives its repository, if it has one, the services it calls and, except `UserService`, the clock. |
| Constructor Injection [1] | [`PostgresUserRepository`](https://github.com/MESW-LES-2627/les-project-group-8/blob/c0b733f7f07cbe90d035531cc9bd3b1cded3981b/backend/users/repository.py#L21-L22), [`PostgresPoolRepository`](https://github.com/MESW-LES-2627/les-project-group-8/blob/c0b733f7f07cbe90d035531cc9bd3b1cded3981b/backend/pools/repository.py#L63-L64), [`PostgresPickRepository`](https://github.com/MESW-LES-2627/les-project-group-8/blob/c0b733f7f07cbe90d035531cc9bd3b1cded3981b/backend/picks/repository.py#L22-L23) | Each receives `get_connection`, which [`use_request_transaction`](https://github.com/MESW-LES-2627/les-project-group-8/blob/c0b733f7f07cbe90d035531cc9bd3b1cded3981b/backend/shared/db.py#L38-L72) returns for the request's transaction. |
| Constructor Injection [1] | [`TokenVerifier`](https://github.com/MESW-LES-2627/les-project-group-8/blob/c0b733f7f07cbe90d035531cc9bd3b1cded3981b/backend/shared/auth.py#L27-L51) | Receives how to find a token's signing key, from the published keys (`for_jwks`) or one test key (`for_public_key`). |
| Constructor Injection, in a factory function | `create_*_blueprint`, such as [`create_pools_blueprint`](https://github.com/MESW-LES-2627/les-project-group-8/blob/c0b733f7f07cbe90d035531cc9bd3b1cded3981b/backend/pools/routes.py#L22-L24), and [`create_login_guard`](https://github.com/MESW-LES-2627/les-project-group-8/blob/c0b733f7f07cbe90d035531cc9bd3b1cded3981b/backend/shared/auth.py#L69) | Receive their collaborators once and keep them in a closure. We treat these factories as constructors because they play that role. |
| Two implementations of a dependency | [`Clock`](https://github.com/MESW-LES-2627/les-project-group-8/blob/c0b733f7f07cbe90d035531cc9bd3b1cded3981b/backend/shared/clock.py#L6-L10), with `system_clock` or [`FakeClock`](https://github.com/MESW-LES-2627/les-project-group-8/blob/c0b733f7f07cbe90d035531cc9bd3b1cded3981b/backend/tests/fakes.py#L38-L45), and `Postgres*Repository` or `Fake*Repository` | The code that uses them sees only the calls it makes. |

**Illustration:**

```mermaid
classDiagram
    direction LR
    class create_app {
        <<Composition Root>>
        +create_app(user_repo, pool_repo, pick_repo, token_verifier, clock, db_pool) Flask
    }
    class client_fixture {
        <<Test composition>>
        +client(user_repo, pool_repo, pick_repo, clock)
    }
    class PoolService {
        +PoolService(repository, clock)
    }
    class PickService {
        +PickService(repository, pools, clock)
    }
    class PostgresPoolRepository {
        +PostgresPoolRepository(get_connection)
    }
    class FakePoolRepository
    class Clock {
        <<type>>
        +__call__() datetime
    }
    class system_clock {
        <<function>>
    }
    class FakeClock {
        +now: datetime
    }
    client_fixture ..> create_app : passes fakes and FakeClock
    create_app ..> PoolService : builds, injects repository and clock
    create_app ..> PickService : builds, injects repository, PoolService and clock
    PickService --> PoolService : pools
    PoolService --> PostgresPoolRepository : repository, in production
    PoolService --> FakePoolRepository : repository, in tests
    PoolService --> Clock : clock
    Clock <|.. system_clock : in production
    Clock <|.. FakeClock : in tests
```

*Dependency Injection for the pools slice. `create_app` chooses each
implementation, and `PoolService` and `PickService` only use what they receive.*

### Consequences and alternatives

**Advantages.**

- *An implementation is replaced without changing its users.* The three
  commits that moved to Psycopg, [`7d3a4f0`](https://github.com/MESW-LES-2627/les-project-group-8/commit/7d3a4f044c72c964bc65dc27a9ce1d569fb750f6)
  (connections and Users), [`6f61dd8`](https://github.com/MESW-LES-2627/les-project-group-8/commit/6f61dd88a5700ad119d23fe637d83922a152bbed) (Picks) and
  [`1f83dac`](https://github.com/MESW-LES-2627/les-project-group-8/commit/1f83dac40cc7272ed0437146201971d0adf386f9) (Pools), changed one comment in the services. The
  Repository pattern kept the operations the same ([§5.6](#56-repositories--keeping-the-database-behind-collections-of-aggregates)), and injection kept
  the choice of implementation in `create_app`.
- *An existing dependency reaches another user.* When US34 made scoring depend
  on time, `ScoreService` got the clock as one more constructor argument
  ([`39cf2e9`](https://github.com/MESW-LES-2627/les-project-group-8/commit/39cf2e9ff87528e77314807d9dc150f20098b13f)). The callers of
  `create_app` still pass a single clock.
- *The tests run the production code with other parts.* A request goes
  through the real routes, services and domain rules. The
  [US15 test](https://github.com/MESW-LES-2627/les-project-group-8/blob/c0b733f7f07cbe90d035531cc9bd3b1cded3981b/backend/tests/acceptance/test_us15_reveal_picks.py#L13-L40) sets the
  clock a microsecond before and at the deadline, without waiting or patching.

**Disadvantages.**

- *Nothing checks the implicit interface.* This comes from our choice of
  implicit interfaces, not from injection. `create_app` accepts a fake that
  lacks `create_or_replace`, and the error only appears when
  [a Pick is saved](https://github.com/MESW-LES-2627/les-project-group-8/blob/c0b733f7f07cbe90d035531cc9bd3b1cded3981b/backend/picks/service.py#L124-L136). A `Protocol` per
  repository would let a type checker catch it, at the cost of declaring and
  maintaining each interface.
- *The assembly is manual.* A new collaborator changes the constructor call
  and sometimes the order. `PickService` needs `PoolService` first.

**Alternatives.**

- *Each class builds its own collaborators*, as the Pool read the time before
  `0a00d85`. Shorter, but every class knows the configuration and tests patch
  modules.
- *A Service Locator*, such as services kept in `current_app.config`. Fowler
  finds it roughly equivalent for application classes [1], and Seemann calls it
  an anti-pattern because it hides dependencies until run time [4]. We chose
  injection so each class's collaborators show in its signature.
- *A DI container library.* It resolves dependencies by itself as the graph
  grows, but adds registrations or naming conventions to learn. With five
  services, three repositories, a verifier and a clock, manual assembly still
  fits in one readable function and shows the construction order [3].

## 5.4. Layered Architecture — separating business rules from HTTP and storage

The code below is [`b195b03`](https://github.com/MESW-LES-2627/les-project-group-8/tree/b195b034a5567e1fe556f3320d350d11a571e18e) (23 December 2026).

### Problem in context

**History.** In Iteration 0 the domain module depended on the Flask
application. [`Pool.status`](https://github.com/MESW-LES-2627/les-project-group-8/blob/aaf9b548bcc545cc275b786e205b6d1438ae9f6c/backend/pool_api/domain.py#L58-L60) called
[`compute_status` in `app.py`](https://github.com/MESW-LES-2627/les-project-group-8/blob/aaf9b548bcc545cc275b786e205b6d1438ae9f6c/backend/app.py#L31-L41), so checking a deadline built a
Flask app. The layers came on 21 October 2026 with
[`bf42754`](https://github.com/MESW-LES-2627/les-project-group-8/commit/bf4275487ecf3d480a52089c92b089599f65f374) and
[`b704aaf`](https://github.com/MESW-LES-2627/les-project-group-8/commit/b704aaf7df7d4d77984f69097ca06bcfc2af2008)
([#11](https://github.com/MESW-LES-2627/les-project-group-8/issues/11)). [§6.2](6-code-smells.md#62-data-class--pool-bet-and-leaderboardentry)
later moved the services' decisions into the model, and
[§6.8](6-code-smells.md#68-divergent-change--pool-and-bet-parse-raw-http-json-payloads-inside-domain-methods)
took the JSON body out of it.

Saving a Pick is one request, but it holds four concerns that change for
different reasons.

| Concern | When a Member saves a Pick | Changes when |
| :- | :- | :- |
| HTTP | Who is logged in, and which status code and JSON to return | The API or a view changes |
| Use case | Lock and load the Pool, ask it, and save the Pick | The steps change |
| Business rule | Is the User a Member, does the Pool still take Picks, does the answer fit the Bet | The domain changes |
| Storage | The SQL, the row locks and the mapping of rows | The schema or the database changes |

Mixed in one handler, as in
[Iteration 0's `create_pool`](https://github.com/MESW-LES-2627/les-project-group-8/blob/aaf9b548bcc545cc275b786e205b6d1438ae9f6c/backend/app.py#L178-L220),
a change to one concern means reading and risking the other three, and no rule
runs without the web framework. Each new area would also mix them in its own
way. The team needed one structure to repeat in every module, so that "once
you understand one module you understand all of them"
([architecture document](https://github.com/MESW-LES-2627/les-project-group-8/blob/7f487adc5fcf94a05b5511294e1d9b578d05eb3f/docs/architecture.md#L3), 21 October).

### The pattern: selection and implementation

**Pattern and rationale.** We use Layered Architecture (Eric Evans,
*Domain-Driven Design Reference*, 2015, Part II, p. 10). Evans partitions a
program into layers that depend only on the layers below. All the code of the
domain model sits in one layer, and its objects do not display themselves,
store themselves or manage application tasks. He names isolation as the key
goal. Our layers are Presentation (his user interface), Application, Domain and
Infrastructure, and they divide the inside of each business module of
[§3](3-architecture.md#3-high-level-architecture).

*Infrastructure sits above the Domain.* Evans lets a layer depend only on the ones
below it. The
[repositories import the model](https://github.com/MESW-LES-2627/les-project-group-8/blob/b195b034a5567e1fe556f3320d350d11a571e18e/backend/pools/repository.py#L16-L38)
to build Pools from rows, and the Domain imports nothing from them, so
Infrastructure is the higher of the two. The services call a repository that
[`create_app`](https://github.com/MESW-LES-2627/les-project-group-8/blob/b195b034a5567e1fe556f3320d350d11a571e18e/backend/app.py#L31-L71) gives them and never import it
([§5.3](#53-dependency-injection--choosing-each-services-collaborators-in-one-place)).
Evans accepts related patterns, such as Hexagonal Architecture, to the degree
that they keep the domain model free of other concerns.

*A layer may use any layer below it, not only the next one.* The
[serializers](https://github.com/MESW-LES-2627/les-project-group-8/blob/b195b034a5567e1fe556f3320d350d11a571e18e/backend/pools/serializers.py#L29-L40) ask the Pool for
its status and for which results are revealed, without a service method that would
only forward the call.

*No layer calls a higher one by name.* The model reports a broken rule by
raising an exception, and the
[error handlers](https://github.com/MESW-LES-2627/les-project-group-8/blob/b195b034a5567e1fe556f3320d350d11a571e18e/backend/shared/error_handlers.py#L12-L31) turn it into
a status code. When a Resolution must judge the text Picks, the service passes
the Pool [a function that finds them](https://github.com/MESW-LES-2627/les-project-group-8/blob/b195b034a5567e1fe556f3320d350d11a571e18e/backend/resolutions/service.py#L23-L25).

**Mapping to the implementation.**

| Layer | Concrete implementation | Responsibility | Imports |
| --- | --- | --- | --- |
| Presentation | Blueprints such as [`create_picks_blueprint`](https://github.com/MESW-LES-2627/les-project-group-8/blob/b195b034a5567e1fe556f3320d350d11a571e18e/backend/picks/routes.py#L14-L55), the [serializers](https://github.com/MESW-LES-2627/les-project-group-8/blob/b195b034a5567e1fe556f3320d350d11a571e18e/backend/pools/serializers.py#L11-L68) and the [error handlers](https://github.com/MESW-LES-2627/les-project-group-8/blob/b195b034a5567e1fe556f3320d350d11a571e18e/backend/shared/error_handlers.py#L12-L46) | Turn a request into a service call, and a result or an error into JSON and a status code. | Application, Domain |
| Application | [`UserService`](https://github.com/MESW-LES-2627/les-project-group-8/blob/b195b034a5567e1fe556f3320d350d11a571e18e/backend/users/service.py#L13-L15), [`PoolService`](https://github.com/MESW-LES-2627/les-project-group-8/blob/b195b034a5567e1fe556f3320d350d11a571e18e/backend/pools/service.py#L18-L21), [`PickService`](https://github.com/MESW-LES-2627/les-project-group-8/blob/b195b034a5567e1fe556f3320d350d11a571e18e/backend/picks/service.py#L16-L20), [`ResolutionService`](https://github.com/MESW-LES-2627/les-project-group-8/blob/b195b034a5567e1fe556f3320d350d11a571e18e/backend/resolutions/service.py#L12-L16), [`ScoreService`](https://github.com/MESW-LES-2627/les-project-group-8/blob/b195b034a5567e1fe556f3320d350d11a571e18e/backend/scores/service.py#L15-L20), [`pools.requests`](https://github.com/MESW-LES-2627/les-project-group-8/blob/b195b034a5567e1fe556f3320d350d11a571e18e/backend/pools/requests.py#L1-L7) and [`PoolLock`](https://github.com/MESW-LES-2627/les-project-group-8/blob/b195b034a5567e1fe556f3320d350d11a571e18e/backend/pools/locks.py#L6-L18) | Run a use case. [`PickService.save_pick`](https://github.com/MESW-LES-2627/les-project-group-8/blob/b195b034a5567e1fe556f3320d350d11a571e18e/backend/picks/service.py#L103-L115) locks and loads the Pool, asks it and saves the answer. `requests` checks the shape of a JSON body, and `PoolLock` names the lock a use case needs. | Domain, and the services of other modules |
| Domain | [`Pool`](https://github.com/MESW-LES-2627/les-project-group-8/blob/b195b034a5567e1fe556f3320d350d11a571e18e/backend/pools/models.py#L274-L286), [`Bet`](https://github.com/MESW-LES-2627/les-project-group-8/blob/b195b034a5567e1fe556f3320d350d11a571e18e/backend/pools/models.py#L222-L231), the [states](https://github.com/MESW-LES-2627/les-project-group-8/blob/b195b034a5567e1fe556f3320d350d11a571e18e/backend/pools/states.py#L34-L81), the [answer strategies](https://github.com/MESW-LES-2627/les-project-group-8/blob/b195b034a5567e1fe556f3320d350d11a571e18e/backend/pools/answers.py#L114-L142), [`Pick`](https://github.com/MESW-LES-2627/les-project-group-8/blob/b195b034a5567e1fe556f3320d350d11a571e18e/backend/picks/models.py#L10-L19), [`User`](https://github.com/MESW-LES-2627/les-project-group-8/blob/b195b034a5567e1fe556f3320d350d11a571e18e/backend/users/models.py#L6-L10) and the [scoring model](https://github.com/MESW-LES-2627/les-project-group-8/blob/b195b034a5567e1fe556f3320d350d11a571e18e/backend/scores/models.py#L12-L114) | Decide who may act, what each phase allows, which answers are valid, and the scores and ranks. | Other domain modules, and the [exceptions](https://github.com/MESW-LES-2627/les-project-group-8/blob/b195b034a5567e1fe556f3320d350d11a571e18e/backend/shared/errors.py#L1-L21) and text checks in `shared` |
| Infrastructure | [`PostgresUserRepository`](https://github.com/MESW-LES-2627/les-project-group-8/blob/b195b034a5567e1fe556f3320d350d11a571e18e/backend/users/repository.py#L20-L22), [`PostgresPoolRepository`](https://github.com/MESW-LES-2627/les-project-group-8/blob/b195b034a5567e1fe556f3320d350d11a571e18e/backend/pools/repository.py#L71-L73), [`PostgresPickRepository`](https://github.com/MESW-LES-2627/les-project-group-8/blob/b195b034a5567e1fe556f3320d350d11a571e18e/backend/picks/repository.py#L19-L21) and [`use_request_transaction`](https://github.com/MESW-LES-2627/les-project-group-8/blob/b195b034a5567e1fe556f3320d350d11a571e18e/backend/shared/db.py#L38-L72) | Run the SQL, lock rows, map them to domain objects and give each request one transaction. | Domain, and `PoolLock` from Application, to turn it into SQL. `shared/db.py` also imports Flask, to end the transaction with the request. |

A module has only the layers it needs. Resolutions and Scores have no
repository. Both read through the other services, and Resolutions also saves
through `PoolService`.

**Illustrations:**

![Backend layers. Presentation imports Application and Domain. Application and Infrastructure import only the Domain. Application calls the repositories at run time, injected by create_app. The Domain imports no other layer.](../diagrams/3/layered-architecture.svg)

*Imports between the backend layers. The dashed arrow is a call through a
repository that `create_app` injects. `PoolLock`, the clock, authentication and
application setup are omitted.*
[PlantUML source](../diagrams/3/layered-architecture.puml)

![Saving a Pick that is refused. The route calls PickService, which gets the Pool from the repository. The repository waits for the Pool's row, which the Creator's request has locked to lock Picks, and then reads the Pool. PickService asks this Pool, which raises ValidationError, and the error handlers answer 400.](../diagrams/3/layered-save-pick.svg)

*One request across the layers. The Creator is locking Picks, so this request
waits before it reads the Pool. That Pool then refuses the Pick, and Presentation
turns the refusal into a status code. The lock on the User's membership
([§5.5](#55-aggregates--deciding-which-objects-must-change-together)) is omitted.*
[PlantUML source](../diagrams/3/layered-save-pick.puml)

### Consequences and alternatives

**Advantages.**

- *A change can stay in one layer.* When Bet edits (US50) moved into the
  request's transaction, only the repository changed
  ([`f49b884`](https://github.com/MESW-LES-2627/les-project-group-8/commit/f49b884b27ec73198ea428ca88a63d070e2efcf8)). When the
  timestamp formatting of the API got one helper, only Presentation changed
  ([`e239808`](https://github.com/MESW-LES-2627/les-project-group-8/commit/e239808902c687b3eadc6cddfc5909b48c247109)).
- *A rule of the Pool runs once, in the Domain.* The Pool is locked before it is
  read, so no other request can make its answer false before Infrastructure
  saves it. Until
  [`b195b03`](https://github.com/MESW-LES-2627/les-project-group-8/commit/b195b034a5567e1fe556f3320d350d11a571e18e), the repositories repeated many of these rules in SQL, and
  changing one meant changing both places.
- *One rule serves several views.* Home and the Pool page return different
  JSON, and both ask the domain whether a Pool is open.
- *The isolation is checked, not only agreed.* The
  [Import Linter contracts](https://github.com/MESW-LES-2627/les-project-group-8/blob/b195b034a5567e1fe556f3320d350d11a571e18e/backend/.importlinter#L12-L66) fail CI when
  a domain module imports another layer, Flask or Psycopg, when a service
  imports Flask or a repository, or when a repository imports a service. The
  domain contract, added on 22 December, first failed on our own code. The
  exceptions had shared a module with the Flask error handlers since the first
  split, so importing the Pool imported Flask.
- *The modules name their layers the same way*, `routes`, `service`,
  `repository` and `models`, so a reader who knows Picks knows where to look in
  Pools.

**Disadvantages.**

- *The services know about locks.* A use case that writes names the lock it needs
  when it loads the Pool, as [`create_bet`](https://github.com/MESW-LES-2627/les-project-group-8/blob/b195b034a5567e1fe556f3320d350d11a571e18e/backend/pools/service.py#L73-L76) does. The
  SQL stays in the repository, but a storage concern now has a name in the
  Application layer ([ADR 0012](../adr/0012-flask-reaches-postgres-directly.md)).
- *Some rules are also constraints in the database.* A sign-up creates its User
  through a database trigger, without passing through Flask, so a
  [constraint](https://github.com/MESW-LES-2627/les-project-group-8/blob/b195b034a5567e1fe556f3320d350d11a571e18e/backend/migrations/003a_create_user_on_signup.sql#L9-L12)
  also limits the name. Changing such a rule means changing both places.
- *The HTTP status decides the commit.* Each request runs in one transaction,
  committed when the response is under 400
  ([ADR 0012](../adr/0012-flask-reaches-postgres-directly.md)). We chose this so
  that writes across repositories are saved whole or not at all, without a
  unit-of-work object in the services. In exchange, one part of Infrastructure
  knows Flask.
- *One field crosses every layer.* The Pick lock of US46 changed six files in
  `pools` and added a migration
  ([`2775f5b`](https://github.com/MESW-LES-2627/les-project-group-8/commit/2775f5b0d16ad581add746c6454548da13cb0971)). Each
  part has a known place, but there is no shorter path.
- *The API's field names reach past Presentation.* The services receive the
  JSON body and read it, most of them through `pools.requests`, and the home
  list's query string is read in
  [`listing.py`](https://github.com/MESW-LES-2627/les-project-group-8/blob/b195b034a5567e1fe556f3320d350d11a571e18e/backend/pools/listing.py#L102-L113). The Pool takes typed
  values, but its messages still
  [name the field at fault](https://github.com/MESW-LES-2627/les-project-group-8/blob/b195b034a5567e1fe556f3320d350d11a571e18e/backend/pools/models.py#L636-L638), because
  the API returns them as they are.
- *The layers do not place a rule by themselves.* The first split left much of
  the business logic in the services until §6.2, and an import check cannot see
  that, so we look for it in review. The User's name limit is in
  [`UserService`](https://github.com/MESW-LES-2627/les-project-group-8/blob/b195b034a5567e1fe556f3320d350d11a571e18e/backend/users/service.py#L30-L36), because `User` is
  plain data, and the [serializers](https://github.com/MESW-LES-2627/les-project-group-8/blob/b195b034a5567e1fe556f3320d350d11a571e18e/backend/pools/serializers.py#L46-L48)
  choose the fields that only the Creator gets. The domain contract also lists
  its modules by name, so a new one must be added to it.

**Alternatives.**

- *Flask handlers with extracted helpers*, our first code, which already had
  [`validate_pool_payload`](https://github.com/MESW-LES-2627/les-project-group-8/blob/aaf9b548bcc545cc275b786e205b6d1438ae9f6c/backend/app.py#L63-L116).
  Shorter with two endpoints, but each handler still chose a store and called
  the database itself.
- *Hexagonal Architecture with declared ports.* Our repositories already depend
  on the model and arrive by injection. What is missing is a declared interface
  for each, one more type for a single production implementation.
- *Rules decided in the database*, as row-level security policies or SQL
  functions. We use the database to protect the rules, not to decide them.
  Deciding there would split them between SQL and Python
  ([ADR 0003](../adr/0003-flask-is-the-only-door-to-app-tables.md)), and changing
  how many Outcomes a Bet may have would need a migration.

## 5.5. Aggregates — deciding which objects must change together

The code below is [`b195b03`](https://github.com/MESW-LES-2627/les-project-group-8/tree/b195b034a5567e1fe556f3320d350d11a571e18e) (23 December 2026).

### Problem in context

**History.** The [Iteration 0 board](2-domain.md#21-eventstorming-results)
drew seven aggregates, but not which rules must hold when one of them changes.
[ADR 0004](../adr/0004-pools-contain-bets.md) (4 November 2026) put Bets inside
the Pool and left Picks outside.
[ADR 0011](../adr/0011-every-join-needs-the-creators-approval.md) (5 December)
brought the Members in. The rules themselves moved from the services into the
Pool with [§6.2](6-code-smells.md#62-data-class--pool-bet-and-leaderboardentry).

Most of our rules involve several objects at once.

| Rule | Objects involved |
| :- | :- |
| A Pick comes from a Member, while the Pool is open and the Bet unresolved, and its answer fits the Bet | Pool, Membership, Bet, Outcome, Pick |
| A Resolution comes from the Decider, after the deadline, and names an Outcome of its Bet | Pool, Bet, Outcome |
| Outcomes are not replaced once the Bet has Picks (US50) | Pool, Bet, Outcome, Pick |
| Nobody asks to join, or is approved, after the Pool locks | Pool, Membership |

They also change at the same time. Members pick while the Creator edits a Bet,
approves requests or locks the Pool. If each object were saved by itself, a
service would have to check every rule above between them. If all of them were
one unit, every Pick would change the Pool, and Members picking at the same
moment would wait for each other. We had to choose which objects change
together.

### The pattern: selection and implementation

**Pattern and rationale.** We use Aggregates (Eric Evans, *Domain-Driven Design
Reference*, 2015, Part II, p. 16). Evans clusters entities and value objects
into aggregates and makes one entity the root of each. Outside objects hold
references to the root only, and the root, or a designated mechanism, enforces
the invariants of the whole. The same boundaries govern transactions. Inside
one, rules apply synchronously, and across boundaries updates are asynchronous.

The Pool is the root because the rules are about its deadline, its Creator, its
Decider, its Members and its Bets, so a loaded Pool can check almost all of
them. Two rules also depend on Picks, and there the service passes the fact in,
[whether the Bet has Picks](https://github.com/MESW-LES-2627/les-project-group-8/blob/b195b034a5567e1fe556f3320d350d11a571e18e/backend/pools/service.py#L83-L84) or
[which ones to judge](https://github.com/MESW-LES-2627/les-project-group-8/blob/b195b034a5567e1fe556f3320d350d11a571e18e/backend/resolutions/service.py#L23-L25). A Pick is
its own aggregate because each Member writes only their own, and saving it
should not change the Pool that the other Members are using.

*We lock the same boundary.* A request that writes in a Pool
[locks its row](https://github.com/MESW-LES-2627/les-project-group-8/blob/b195b034a5567e1fe556f3320d350d11a571e18e/backend/pools/repository.py#L136-L141) before it reads the
aggregate, and reads the clock only then. Nobody else can change the Pool until
the transaction ends, so no other request can make the root's decision false
before it is saved ([ADR 0012](../adr/0012-flask-reaches-postgres-directly.md)).
The lock does not stop time, so a deadline can still pass between the clock read
and the commit. Saving or withdrawing a Pick shares the lock, and every other
change takes it alone.

**Mapping to the implementation.**

| Role in Evans | Here | How it works |
| --- | --- | --- |
| Root | [`Pool`](https://github.com/MESW-LES-2627/les-project-group-8/blob/b195b034a5567e1fe556f3320d350d11a571e18e/backend/pools/models.py#L273-L595) | A service loads it and calls one of its methods, which returns what to save or only allows the change. |
| Entity inside | [`Bet`](https://github.com/MESW-LES-2627/les-project-group-8/blob/b195b034a5567e1fe556f3320d350d11a571e18e/backend/pools/models.py#L221-L270) | Has its own id and is reached through [`Pool.find_bet`](https://github.com/MESW-LES-2627/les-project-group-8/blob/b195b034a5567e1fe556f3320d350d11a571e18e/backend/pools/models.py#L352-L353). A service holds one only during a request, which Evans allows. |
| Values inside | [`Memberships`](https://github.com/MESW-LES-2627/les-project-group-8/blob/b195b034a5567e1fe556f3320d350d11a571e18e/backend/pools/models.py#L87-L127), [`Outcome`](https://github.com/MESW-LES-2627/les-project-group-8/blob/b195b034a5567e1fe556f3320d350d11a571e18e/backend/pools/models.py#L130-L133), [`ChoiceResolution` and `TextResolution`](https://github.com/MESW-LES-2627/les-project-group-8/blob/b195b034a5567e1fe556f3320d350d11a571e18e/backend/pools/answers.py#L86-L108) | Frozen, so a change replaces them. |
| Other roots | [`Pick`](https://github.com/MESW-LES-2627/les-project-group-8/blob/b195b034a5567e1fe556f3320d350d11a571e18e/backend/picks/models.py#L10-L19) and [`User`](https://github.com/MESW-LES-2627/les-project-group-8/blob/b195b034a5567e1fe556f3320d350d11a571e18e/backend/users/models.py#L6-L10) | A Pick holds a `bet_id` and its User, never a Pool. The Pool holds Users as [`UserSummary`](https://github.com/MESW-LES-2627/les-project-group-8/blob/b195b034a5567e1fe556f3320d350d11a571e18e/backend/pools/models.py#L53-L62) values, an id and a name. |
| One repository per root | [`PostgresPoolRepository`](https://github.com/MESW-LES-2627/les-project-group-8/blob/b195b034a5567e1fe556f3320d350d11a571e18e/backend/pools/repository.py#L71-L73), [`PostgresPickRepository`](https://github.com/MESW-LES-2627/les-project-group-8/blob/b195b034a5567e1fe556f3320d350d11a571e18e/backend/picks/repository.py#L19-L21), [`PostgresUserRepository`](https://github.com/MESW-LES-2627/les-project-group-8/blob/b195b034a5567e1fe556f3320d350d11a571e18e/backend/users/repository.py#L20-L22) | Bets, Outcomes and Memberships are written only by the Pool's repository. |
| Enforcement | The root, on a locked Pool | A service names the [lock](https://github.com/MESW-LES-2627/les-project-group-8/blob/b195b034a5567e1fe556f3320d350d11a571e18e/backend/pools/locks.py#L6-L18) and asks the root once. The write does not check again. |

**The invariants.** Each one is a rule of the root, and the last column shows
what the database also guarantees by itself.

| Invariant | Checked by the root | Also kept by the database |
| --- | --- | --- |
| Only the Creator adds and edits Bets. A new Bet or new Outcomes need the Pool open, and Outcomes are never replaced once the Bet has Picks | [`add_bet`](https://github.com/MESW-LES-2627/les-project-group-8/blob/b195b034a5567e1fe556f3320d350d11a571e18e/backend/pools/models.py#L355-L359), [`bet_changes_from`](https://github.com/MESW-LES-2627/les-project-group-8/blob/b195b034a5567e1fe556f3320d350d11a571e18e/backend/pools/models.py#L361-L378) | Nothing |
| Only Members make and withdraw Picks, while the Pool is open and the Bet unresolved | [`answer`](https://github.com/MESW-LES-2627/les-project-group-8/blob/b195b034a5567e1fe556f3320d350d11a571e18e/backend/pools/models.py#L555-L568), [`require_pick_withdrawal`](https://github.com/MESW-LES-2627/les-project-group-8/blob/b195b034a5567e1fe556f3320d350d11a571e18e/backend/pools/models.py#L570-L578) | [Keys](https://github.com/MESW-LES-2627/les-project-group-8/blob/b195b034a5567e1fe556f3320d350d11a571e18e/backend/migrations/20261104210948_pool_contains_bets.sql#L41-L46) tie a Pick to an Outcome of its Bet. They alone keep one Pick per Bet and User, which the root does not check. |
| Only the Decider resolves a Bet, once and after the deadline | [`resolve`](https://github.com/MESW-LES-2627/les-project-group-8/blob/b195b034a5567e1fe556f3320d350d11a571e18e/backend/pools/models.py#L580-L595) | A [key](https://github.com/MESW-LES-2627/les-project-group-8/blob/b195b034a5567e1fe556f3320d350d11a571e18e/backend/migrations/20261104210948_pool_contains_bets.sql#L49-L52) ties the winning Outcome to its Bet. |
| A resolved Bet, or a Pool with one, is never deleted | [`require_bet_deletion`, `require_deletion`](https://github.com/MESW-LES-2627/les-project-group-8/blob/b195b034a5567e1fe556f3320d350d11a571e18e/backend/pools/models.py#L380-L390) | Nothing |
| Only the Creator edits the Pool, a Closed Pool never reopens, the Pick lock is never after the deadline, and a revealed Bet is never hidden again | [`changes_from`](https://github.com/MESW-LES-2627/les-project-group-8/blob/b195b034a5567e1fe556f3320d350d11a571e18e/backend/pools/models.py#L392-L427) | A [constraint](https://github.com/MESW-LES-2627/les-project-group-8/blob/b195b034a5567e1fe556f3320d350d11a571e18e/backend/migrations/20261215120000_pool_pick_lock.sql#L6-L8) keeps the Pick lock no later than the deadline. |
| Users join only while the Pool is open, with one Membership each | [`request_join`](https://github.com/MESW-LES-2627/les-project-group-8/blob/b195b034a5567e1fe556f3320d350d11a571e18e/backend/pools/models.py#L509-L520), [`approve`, `approve_all`](https://github.com/MESW-LES-2627/les-project-group-8/blob/b195b034a5567e1fe556f3320d350d11a571e18e/backend/pools/models.py#L531-L541) | The [primary key](https://github.com/MESW-LES-2627/les-project-group-8/blob/b195b034a5567e1fe556f3320d350d11a571e18e/backend/migrations/20261205140000_memberships.sql#L11-L17) allows one Membership for each User. |
| The Creator is always a Member | [`membership_of`](https://github.com/MESW-LES-2627/les-project-group-8/blob/b195b034a5567e1fe556f3320d350d11a571e18e/backend/pools/models.py#L94-L99), [`remove`](https://github.com/MESW-LES-2627/les-project-group-8/blob/b195b034a5567e1fe556f3320d350d11a571e18e/backend/pools/models.py#L498-L504), [`leave`](https://github.com/MESW-LES-2627/les-project-group-8/blob/b195b034a5567e1fe556f3320d350d11a571e18e/backend/pools/models.py#L548-L553) | [Triggers](https://github.com/MESW-LES-2627/les-project-group-8/blob/b195b034a5567e1fe556f3320d350d11a571e18e/backend/migrations/20261205140000_memberships.sql#L30-L63) add the Creator and refuse to remove them. |

**Illustration:**

![Class diagram of three aggregates. The Pool aggregate has Pool as root, with Memberships, Bets, Outcomes and Resolutions inside. Pick and User are aggregates of their own. A Pick refers to its Bet by id and to its User, and a text Resolution refers to the Picks it judged. Each repository loads and saves one root.](../diagrams/3/aggregates.svg)

*The three aggregates. Roots are dark green, filled diamonds join the parts of
the Pool, and dashed arrows are references to another aggregate. The Pool's
reference to its Decider is omitted.*
[PlantUML source](../diagrams/3/aggregates.puml)

[§5.4](#54-layered-architecture--separating-business-rules-from-http-and-storage)
shows a Pick that waits while the Creator locks Picks, and is then refused.

### Consequences and alternatives

**Advantages.**

- *One place decides, once.* Every invariant above is checked inside the Pool,
  and a use case such as
  [`PoolService.create_bet`](https://github.com/MESW-LES-2627/les-project-group-8/blob/b195b034a5567e1fe556f3320d350d11a571e18e/backend/pools/service.py#L73-L76) only
  locks, asks and saves. Before §6.2 the rules were spread over four services.
- *The Picks of two Members do not wait for each other.* A Pick is one row per Bet
  and User, and saving it never writes the Pool. Its lock on the Pool is shared.
  Two Picks of the same User do wait, on
  [their membership row](https://github.com/MESW-LES-2627/les-project-group-8/blob/b195b034a5567e1fe556f3320d350d11a571e18e/backend/picks/repository.py#L56-L66).
- *New rules had a place to go.* From Join requests (US35) to withdrawing a
  Pick (US56), the Pool stories of Iteration 4 added rules to the root, and
  none needed a new aggregate or repository.

**Disadvantages.**

- *One transaction can span two aggregates.* Removing a Member and deleting
  their Picks
  ([`remove_member`](https://github.com/MESW-LES-2627/les-project-group-8/blob/b195b034a5567e1fe556f3320d350d11a571e18e/backend/picks/service.py#L27-L34)) changes both,
  and deleting a Bet or a Pool deletes its Picks by
  [cascade](https://github.com/MESW-LES-2627/les-project-group-8/blob/b195b034a5567e1fe556f3320d350d11a571e18e/backend/migrations/20261104210948_pool_contains_bets.sql#L42-L44).
  Evans would update the second one asynchronously. We commit the whole request
  instead ([ADR 0012](../adr/0012-flask-reaches-postgres-directly.md)), so each
  change is saved whole or not at all.
- *Changes to one Pool wait for each other.* Evans warns that cautious locking
  makes users interfere with each other for no reason. Here two Users who ask to
  join the same Pool run one after the other, and a Pick waits while another User
  asks to join or the Creator edits the description. Each one holds one of the
  [4 connections](https://github.com/MESW-LES-2627/les-project-group-8/blob/b195b034a5567e1fe556f3320d350d11a571e18e/backend/shared/db.py#L21-L30) of its
  process while it waits. A request that only reads waits for no lock, but it
  needs a free connection too.
- *Nothing warns us when a use case forgets the lock.* `get_pool` also reads
  without one, for requests that change nothing, and a new use case that calls it
  that way would bring the races back with no error. The
  [tests with two connections](https://github.com/MESW-LES-2627/les-project-group-8/blob/b195b034a5567e1fe556f3320d350d11a571e18e/backend/tests/integration/test_concurrent_requests.py#L157-L255)
  cover the use cases of today, so a new one needs its own.
- *Most of the aggregate is loaded to change one part.* Saving one Pick
  [reads the Pool](https://github.com/MESW-LES-2627/les-project-group-8/blob/b195b034a5567e1fe556f3320d350d11a571e18e/backend/pools/repository.py#L169-L205) with every
  Bet, Outcome and Membership, although it needs one Bet and one Membership. In
  exchange, a service can call any method of the root. Two cases load less.
  Editing or deleting a Bet loads
  [only that Bet](https://github.com/MESW-LES-2627/les-project-group-8/blob/b195b034a5567e1fe556f3320d350d11a571e18e/backend/pools/repository.py#L153-L157), and the home
  list builds each Pool
  [without its Bets](https://github.com/MESW-LES-2627/les-project-group-8/blob/b195b034a5567e1fe556f3320d350d11a571e18e/backend/pools/listing.py#L34-L56) and counts them
  apart.
- *The root grows with every rule.* `Pool` has 41 methods. The pattern needs
  one root, not one class, so the membership queries are in `Memberships`
  ([§6.7](6-code-smells.md#67-large-class--pool-handles-lifecycle-bets-membership-and-join-requests)),
  and the phase and answer rules in the states
  ([§5.2](#52-state--what-a-pool-and-a-bet-allow-in-each-phase)) and strategies
  ([§5.1](#51-strategy--validating-a-picks-answer-by-the-bets-answer-type)).
- *A Pick refers to a Bet, not to the root.* Evans allows only references to
  the root. ADR 0004 gives each User one Pick per Bet, so the Bet's id is part
  of what identifies a Pick. The code still asks the Pool, which
  [finds the Bet](https://github.com/MESW-LES-2627/les-project-group-8/blob/b195b034a5567e1fe556f3320d350d11a571e18e/backend/pools/models.py#L559-L568) among its own.

**Alternatives.**

- *The board's boundaries*, with Bet, Membership and Resolution as aggregates.
  Every rule in the first table would cross them, so the checks would go back
  to the services, with three more repositories and their fakes.
- *One aggregate, with the Picks inside the Pool.* Deleting a Bet already
  deletes its Picks, and the two rules that depend on Picks could be checked
  like the others. But each Pick would change the Pool, and Members would wait
  for each other.
- *A lock only at the write, which checks the rules again*, as we did until
  [`b195b03`](https://github.com/MESW-LES-2627/les-project-group-8/commit/b195b034a5567e1fe556f3320d350d11a571e18e). Join requests did not wait for each other, and
  Picks did not wait for them, but the rules existed twice. Five writes lacked
  their check until 22 December
  ([`74fa036`](https://github.com/MESW-LES-2627/les-project-group-8/commit/74fa03676691c59602c86519e198be6a162de304)), and two races stayed
  open. A text Pick saved while its Bet was resolved got no judgement, and
  deleting a former Member's Picks could also delete one they made after coming
  back. The lock closed both, and [two tests](https://github.com/MESW-LES-2627/les-project-group-8/blob/b195b034a5567e1fe556f3320d350d11a571e18e/backend/tests/integration/test_concurrent_requests.py#L106-L154)
  reproduce them.
- *A version number on the Pool*, compared by every write. No request would wait
  before it decides.
  But any change to the Pool, such as a new description, would refuse a Join
  request being saved at that moment, or make it start again. The rules that
  depend on Picks would still need a lock, because a Pick does not change the
  Pool.

## 5.6. Repositories — keeping the database behind collections of aggregates

The code below is [`b195b03`](https://github.com/MESW-LES-2627/les-project-group-8/tree/b195b034a5567e1fe556f3320d350d11a571e18e) (23 December 2026).

### Problem in context

**History.** Our first backend refactoring (21 October 2026) moved the database
queries out of the Flask handlers and into
[a Pool repository](https://github.com/MESW-LES-2627/les-project-group-8/blob/b704aaf7df7d4d77984f69097ca06bcfc2af2008/backend/pools/repository.py#L15-L42).
It used the `supabase` library, which
[was already set up](https://github.com/MESW-LES-2627/les-project-group-8/blob/7f487adc5fcf94a05b5511294e1d9b578d05eb3f/docs/architecture.md#L106-L110),
and we noted then that plain SQL would replace it if we needed transactions.
[ADR 0012](../adr/0012-flask-reaches-postgres-directly.md) made that change in
Iteration 4.

The rules of [§5.5](#55-aggregates--deciding-which-objects-must-change-together)
work on whole objects, and Postgres holds rows in six tables. We had to decide
how much of the database the rest of the code should see.

- *A Pool is not a row.* Loading one takes
  [three queries](https://github.com/MESW-LES-2627/les-project-group-8/blob/b195b034a5567e1fe556f3320d350d11a571e18e/backend/pools/repository.py#L169-L205), for the Pool
  with its Creator and Decider, for the Bets with their Outcomes, and for the
  Memberships. A Pick's answer is in one of two columns, depending on its type.
  In a service, these details would hide the rule being applied.
- *The database library was a provisional choice.* Whatever the services
  depended on would have to survive its replacement.
- *A query can go around the aggregate.* We saw this in Iteration 2, when Scores
  got a repository of their own although they are not an aggregate. It
  [read the winning Outcome of each Bet](https://github.com/MESW-LES-2627/les-project-group-8/blob/9360edd7fe07be9404730b2b8fdc806349c84cf9/backend/scores/repository.py#L5-L8)
  from its table, and the leaderboard
  [compared it with the Pick](https://github.com/MESW-LES-2627/les-project-group-8/blob/9360edd7fe07be9404730b2b8fdc806349c84cf9/backend/scores/service.py#L20-L24)
  without asking the Pool.

We also wanted the acceptance tests to run without a database.

### The pattern: selection and implementation

**Pattern and rationale.** We use Repositories (Eric Evans, *Domain-Driven
Design Reference*, 2015, Part II, p. 17). For each type of aggregate that needs
global access, Evans creates a service that gives the illusion of an in-memory
collection of its roots. Its methods add and remove objects, select them by
criteria meaningful to domain experts, and return them fully instantiated. That
hides the storage and the query technology. Only roots get a repository, and
the application delegates all storage and access to them.

It fits because Evans starts from the same problems. The complexity of database
access swamps the code that uses it, and unconstrained queries reach inside an
aggregate without its root, so the rules move into queries and services. The
roots chosen in §5.5 already say which repositories we need.

**Mapping to the implementation.**

| Role in Evans | Here | How it works |
| --- | --- | --- |
| A repository for each root | [`PostgresPoolRepository`](https://github.com/MESW-LES-2627/les-project-group-8/blob/b195b034a5567e1fe556f3320d350d11a571e18e/backend/pools/repository.py#L71-L73), [`PostgresPickRepository`](https://github.com/MESW-LES-2627/les-project-group-8/blob/b195b034a5567e1fe556f3320d350d11a571e18e/backend/picks/repository.py#L19-L21), [`PostgresUserRepository`](https://github.com/MESW-LES-2627/les-project-group-8/blob/b195b034a5567e1fe556f3320d350d11a571e18e/backend/users/repository.py#L20-L22) | Bets, Outcomes, Memberships and Resolutions are saved through the Pool's. Scores are not stored, so [`ScoreService`](https://github.com/MESW-LES-2627/les-project-group-8/blob/b195b034a5567e1fe556f3320d350d11a571e18e/backend/scores/service.py#L15-L20) has no repository and reads through the other services. |
| An in-memory collection | [`FakePoolRepository`](https://github.com/MESW-LES-2627/les-project-group-8/blob/b195b034a5567e1fe556f3320d350d11a571e18e/backend/tests/fakes/pools.py#L49-L53), [`FakePickRepository`](https://github.com/MESW-LES-2627/les-project-group-8/blob/b195b034a5567e1fe556f3320d350d11a571e18e/backend/tests/fakes/picks.py#L13-L17), [`FakeUserRepository`](https://github.com/MESW-LES-2627/les-project-group-8/blob/b195b034a5567e1fe556f3320d350d11a571e18e/backend/tests/fakes/users.py#L8-L10) | The Postgres repositories give the illusion of a collection. In the tests, fakes with the same methods are one, made of lists and dictionaries. |
| A well-known global interface | The methods that a repository and its fake share | [`create_app`](https://github.com/MESW-LES-2627/les-project-group-8/blob/b195b034a5567e1fe556f3320d350d11a571e18e/backend/app.py#L44-L56) passes the repository to its service ([§5.3](#53-dependency-injection--choosing-each-services-collaborators-in-one-place)), so nothing is global. The interface is implicit, as is usual in Python. An [import contract](https://github.com/MESW-LES-2627/les-project-group-8/blob/b195b034a5567e1fe556f3320d350d11a571e18e/backend/.importlinter#L57-L66) makes the other modules go through the service. |
| Methods that add and remove | [`create_pool`](https://github.com/MESW-LES-2627/les-project-group-8/blob/b195b034a5567e1fe556f3320d350d11a571e18e/backend/pools/repository.py#L207-L225), [`delete_pool`](https://github.com/MESW-LES-2627/les-project-group-8/blob/b195b034a5567e1fe556f3320d350d11a571e18e/backend/pools/repository.py#L252-L254), [`create_or_replace`](https://github.com/MESW-LES-2627/les-project-group-8/blob/b195b034a5567e1fe556f3320d350d11a571e18e/backend/picks/repository.py#L68-L81) | The service makes one call, and the repository writes the rows it needs. The repository never commits, because the transaction belongs to the [request](https://github.com/MESW-LES-2627/les-project-group-8/blob/b195b034a5567e1fe556f3320d350d11a571e18e/backend/shared/db.py#L38-L72) (ADR 0012). |
| Selection by meaningful criteria | [`get_pool_for_bet`](https://github.com/MESW-LES-2627/les-project-group-8/blob/b195b034a5567e1fe556f3320d350d11a571e18e/backend/pools/repository.py#L153-L157), [`list_pools`](https://github.com/MESW-LES-2627/les-project-group-8/blob/b195b034a5567e1fe556f3320d350d11a571e18e/backend/pools/repository.py#L75-L94), [`list_all_picks`](https://github.com/MESW-LES-2627/les-project-group-8/blob/b195b034a5567e1fe556f3320d350d11a571e18e/backend/picks/repository.py#L23-L30), [`pool_ids_with_picks`](https://github.com/MESW-LES-2627/les-project-group-8/blob/b195b034a5567e1fe556f3320d350d11a571e18e/backend/picks/repository.py#L32-L39) | The criteria use the words of the glossary, such as the Pool that owns a Bet or the Pools a User is a Member of. |
| Fully instantiated objects | [`_to_pool`](https://github.com/MESW-LES-2627/les-project-group-8/blob/b195b034a5567e1fe556f3320d350d11a571e18e/backend/pools/repository.py#L358-L379), [`_to_bet`](https://github.com/MESW-LES-2627/les-project-group-8/blob/b195b034a5567e1fe556f3320d350d11a571e18e/backend/pools/repository.py#L402-L416), [`_to_resolution`](https://github.com/MESW-LES-2627/les-project-group-8/blob/b195b034a5567e1fe556f3320d350d11a571e18e/backend/pools/repository.py#L419-L424), [`_to_pick`](https://github.com/MESW-LES-2627/les-project-group-8/blob/b195b034a5567e1fe556f3320d350d11a571e18e/backend/picks/repository.py#L84-L93) | Rows become a Pool with its Bets, Outcomes, Resolutions and Memberships, or a Pick with its answer. No service sees a row. Two reads return only part of a Pool, as the disadvantages explain. |
| Application logic that delegates | [`PoolService.create_bet`](https://github.com/MESW-LES-2627/les-project-group-8/blob/b195b034a5567e1fe556f3320d350d11a571e18e/backend/pools/service.py#L73-L76), [`PickService.save_pick`](https://github.com/MESW-LES-2627/les-project-group-8/blob/b195b034a5567e1fe556f3320d350d11a571e18e/backend/picks/service.py#L103-L115) | A service loads through the repository, asks the model and saves through the repository. |

**Illustration:**

![Class diagram. PoolService, PickService and UserService each call one set of repository methods that the code does not declare. A Postgres repository and an in-memory fake offer each set. Only the Postgres repositories use the connection of the request. ScoreService has no repository and calls the three services.](../diagrams/3/repositories.svg)

*The three repositories and their fakes. The dashed boxes are the methods each
pair shares, which the code does not declare. `ResolutionService` is omitted. It
also has no repository.*
[PlantUML source](../diagrams/3/repositories.puml)

### Consequences and alternatives

**Advantages.**

- *The database library changed and the model did not.* On 15 December the
  repositories moved from the `supabase` library to SQL over Psycopg in three
  commits, for [Users](https://github.com/MESW-LES-2627/les-project-group-8/commit/7d3a4f044c72c964bc65dc27a9ce1d569fb750f6),
  [Picks](https://github.com/MESW-LES-2627/les-project-group-8/commit/6f61dd88a5700ad119d23fe637d83922a152bbed) and
  [Pools](https://github.com/MESW-LES-2627/les-project-group-8/commit/1f83dac40cc7272ed0437146201971d0adf386f9). `create_app`
  passed the new connection. No model, route, fake or acceptance test changed,
  nor did the logic of the services.
- *Postgres stays in four files.* Only `shared/db.py` and the three
  repositories import Psycopg, and
  [CI fails](https://github.com/MESW-LES-2627/les-project-group-8/blob/b195b034a5567e1fe556f3320d350d11a571e18e/backend/.importlinter#L21-L55) if a service or the domain
  does.
- *The acceptance tests need no database.* They run the real routes, services and
  model on the fakes
  ([`conftest.py`](https://github.com/MESW-LES-2627/les-project-group-8/blob/b195b034a5567e1fe556f3320d350d11a571e18e/backend/tests/conftest.py#L16-L46)).
- *A write only saves.* The Pool is locked before it is read
  ([§5.5](#55-aggregates--deciding-which-objects-must-change-together)), so the
  repository repeats none of its rules. Until [`b195b03`](https://github.com/MESW-LES-2627/les-project-group-8/commit/b195b034a5567e1fe556f3320d350d11a571e18e) most writes
  repeated some of them and returned `None` when one failed, and
  [`approve_request`](https://github.com/MESW-LES-2627/les-project-group-8/blob/21897c63b000aa5e70b4356d22e8e9fc7ee457ca/backend/pools/service.py#L209-L217) read
  the Pool again to find the reason. Now it
  [asks once and saves](https://github.com/MESW-LES-2627/les-project-group-8/blob/b195b034a5567e1fe556f3320d350d11a571e18e/backend/pools/service.py#L138-L141).
- *Scores use the same rules as the other pages.* We
  [removed the leaderboard's own repository](https://github.com/MESW-LES-2627/les-project-group-8/commit/036c79ef4df2686ec13f1ac2909ca8c0016a2082),
  and now [the Bet says](https://github.com/MESW-LES-2627/les-project-group-8/blob/b195b034a5567e1fe556f3320d350d11a571e18e/backend/scores/models.py#L35) whether a Pick
  is correct.

**Disadvantages.**

- *Every method is written twice.* The acceptance tests run on the fakes, the
  integration tests run on Postgres, and nothing compares the two. When both
  have the same fault, both suites can pass. Until
  [`37c3cdb`](https://github.com/MESW-LES-2627/les-project-group-8/commit/37c3cdb16fcc12cd7748f0a8344d9fec2d08d461), both compared
  the Pick lock with the time a request arrived, so a request that had waited
  could still save a Pick after the lock.
- *Each kind of change needs its own method.* In a real collection, changing the
  loaded Pool would be enough. Here a method must write the rows, so the Pool's
  repository has 17 public methods and grows with the stories.
- *A rule is in a query too.* Evans uses repositories to keep the rules in the
  model. The home list
  [filters unlisted Pools in SQL](https://github.com/MESW-LES-2627/les-project-group-8/blob/b195b034a5567e1fe556f3320d350d11a571e18e/backend/pools/repository.py#L92-L95),
  a rule that [`Pool.readable_by`](https://github.com/MESW-LES-2627/les-project-group-8/blob/b195b034a5567e1fe556f3320d350d11a571e18e/backend/pools/models.py#L487-L492)
  has too, so that we do not load every Pool to show a few.
- *The locks break the illusion of a collection.* `get_pool` takes the lock that
  a request needs, and
  [`lock_member`](https://github.com/MESW-LES-2627/les-project-group-8/blob/b195b034a5567e1fe556f3320d350d11a571e18e/backend/picks/repository.py#L56-L66) only makes another
  request wait. In [the fakes](https://github.com/MESW-LES-2627/les-project-group-8/blob/b195b034a5567e1fe556f3320d350d11a571e18e/backend/tests/fakes/picks.py#L50-L51)
  a lock does nothing, so only the integration tests can show that one is missing.
- *Two reads return part of a Pool.*
  [`get_pool_for_bet`](https://github.com/MESW-LES-2627/les-project-group-8/blob/b195b034a5567e1fe556f3320d350d11a571e18e/backend/pools/repository.py#L153-L157) loads one
  Bet, and [`list_pools`](https://github.com/MESW-LES-2627/les-project-group-8/blob/b195b034a5567e1fe556f3320d350d11a571e18e/backend/pools/repository.py#L382-L391) loads
  no Bets and only the viewer's Membership, because their callers need no more.
  Nothing stops new code from asking such a Pool about what was not loaded. A
  Pool from the list would always answer that it can be deleted.
- *Reading whole aggregates costs more than one query.* A Record shows the
  results of one User, but it
  [loads each selected Pool and all of its Picks](https://github.com/MESW-LES-2627/les-project-group-8/blob/b195b034a5567e1fe556f3320d350d11a571e18e/backend/scores/service.py#L66-L89).

**Alternatives.**

- *Services that query the database*, as our first handlers did. This saves a
  repository and a fake in each module. But the move to Psycopg would have
  meant editing the services, next to the use cases, and testing a use case
  would need a database.
- *One class for each table.* Services would build a Pool from four tables
  themselves, and could insert a Bet without asking the Pool. The rules of §5.5
  would hold only if every use case remembered to load it first.
- *One `save(pool)` for every change*, closer to the collection that Evans
  describes. The repository would have fewer methods. But each Join request
  would write the whole Pool, or the repository would have to find out what
  changed. With a method for each change, a write touches only its rows.

An ORM would write the queries and the mapping for us, but the course project
does not allow one (ADR 0012).

## 5.7. Value Objects — describing answers, results and references without identity

The code below is [`21897c6`](https://github.com/MESW-LES-2627/les-project-group-8/tree/21897c63b000aa5e70b4356d22e8e9fc7ee457ca) (22 December 2026).

### Problem in context

**History.** `UserSummary` and `Outcome` started as
[ordinary classes](https://github.com/MESW-LES-2627/les-project-group-8/blob/aaf9b548bcc545cc275b786e205b6d1438ae9f6c/backend/pool_api/domain.py#L19-L34) whose fields
any code could change. Our first backend refactoring (21 October 2026)
[made them immutable](https://github.com/MESW-LES-2627/les-project-group-8/blob/b704aaf7df7d4d77984f69097ca06bcfc2af2008/backend/pools/models.py#L14-L38). Answers and
Resolutions followed with the open-ended Bets of Iteration 3, and `Memberships`
is the most recent, taken out of the Pool in
[§6.7](6-code-smells.md#67-large-class--pool-handles-lifecycle-bets-membership-and-join-requests).

A Pool, a Bet and a Pick have to be followed while they change. Most of what our
rules handle does not. It only describes something, such as an answer, a result,
or who may enter a Pool, and that raised three problems.

- *An answer comes in two kinds.* It is one of the Bet's Outcomes or a free
  text, and a Resolution is a winning Outcome or a judgement of each text. Kept
  as two optional fields, every rule would have to check which one is set.
- *Answers are compared.* A choice is correct when it names the winning Outcome.
  That must not depend on which object holds the answer, or on where it was read
  from.
- *A Pool shows people it does not own.* It has a Creator, a Decider and Members,
  but a User is another aggregate
  ([§5.5](#55-aggregates--deciding-which-objects-must-change-together)). The
  Pool needs only an id and a name for each, not the whole User.

### The pattern: selection and implementation

**Pattern and rationale.** We use Value Objects (Eric Evans, *Domain-Driven
Design Reference*, 2015, Part II, p. 12). Evans separates the objects that only
describe a thing from the ones with an identity, because giving every object an
identity adds work and makes them all look the same. When we care only about the
attributes and logic of an element, he asks us to make it express their meaning,
give it related functionality, treat it as immutable and give it no identity.

Each problem above is about attributes only. Two answers that name the same
Outcome are the same answer, while two Bets with the same statement are still
two Bets. In Python, a `@dataclass(frozen=True)` cannot have its fields
reassigned, and two of them are equal when their fields are.

**Mapping to the implementation.**

| In Evans | Here | How it works |
| --- | --- | --- |
| Only attributes and logic matter | [`ChoiceAnswer`, `TextAnswer`](https://github.com/MESW-LES-2627/les-project-group-8/blob/21897c63b000aa5e70b4356d22e8e9fc7ee457ca/backend/pools/answers.py#L53-L67), [`ChoiceResolution`, `TextResolution`](https://github.com/MESW-LES-2627/les-project-group-8/blob/21897c63b000aa5e70b4356d22e8e9fc7ee457ca/backend/pools/answers.py#L70-L84) | A Pick holds one answer and a Bet at most one Resolution, each of a single kind. |
| Express the meaning of the attributes | [`UserSummary`](https://github.com/MESW-LES-2627/les-project-group-8/blob/21897c63b000aa5e70b4356d22e8e9fc7ee457ca/backend/pools/models.py#L64-L73), [`PoolChanges`](https://github.com/MESW-LES-2627/les-project-group-8/blob/21897c63b000aa5e70b4356d22e8e9fc7ee457ca/backend/pools/models.py#L186-L202) | A `UserSummary` is a User as the Pool shows them, an id and a name. `PoolChanges` is what the Creator changes, and keeps apart a time to clear and a time to leave as it is. |
| Related functionality | [`Memberships`](https://github.com/MESW-LES-2627/les-project-group-8/blob/21897c63b000aa5e70b4356d22e8e9fc7ee457ca/backend/pools/models.py#L98-L138), [`Score`](https://github.com/MESW-LES-2627/les-project-group-8/blob/21897c63b000aa5e70b4356d22e8e9fc7ee457ca/backend/scores/models.py#L12-L25) | `Memberships` answers who is a Member, who left and who is waiting. A `Score` counts a win or a loss. |
| Immutable | `frozen=True`, and `replace` for a changed copy | Approving a Join request [returns a copy](https://github.com/MESW-LES-2627/les-project-group-8/blob/21897c63b000aa5e70b4356d22e8e9fc7ee457ca/backend/pools/models.py#L569-L574) with the new status. Python does not freeze what is inside a field, so since [`5949d01`](https://github.com/MESW-LES-2627/les-project-group-8/commit/5949d017783917fe4e4da822fb7bf25a58f77324) a `TextResolution` keeps a read-only copy of its judgements. |
| Operations without side effects | [`Score.counting`](https://github.com/MESW-LES-2627/les-project-group-8/blob/21897c63b000aa5e70b4356d22e8e9fc7ee457ca/backend/scores/models.py#L20-L25), [`leaderboard`](https://github.com/MESW-LES-2627/les-project-group-8/blob/21897c63b000aa5e70b4356d22e8e9fc7ee457ca/backend/scores/models.py#L47-L54) | One returns a new Score and the other new entries, already ranked ([§5.10](#510-side-effect-free-functions--the-pool-decides-the-repository-writes)). |
| No identity | `ChoiceAnswer`, `Score` | Neither has an id of its own, and two with the same fields are equal. [`Outcome`](https://github.com/MESW-LES-2627/les-project-group-8/blob/21897c63b000aa5e70b4356d22e8e9fc7ee457ca/backend/pools/models.py#L141-L144) and [`Membership`](https://github.com/MESW-LES-2627/les-project-group-8/blob/21897c63b000aa5e70b4356d22e8e9fc7ee457ca/backend/pools/models.py#L84-L90) are closer to entities, as explained below. |

Being frozen is not what makes a value. `User` and `Pick` are frozen too, and
they are entities
([§5.8](#58-entities--what-makes-a-user-pool-bet-or-pick-the-same-thing)). We also
leave out classes that only carry the fields of a request, such as `PoolInput`.

**Illustration:**

![Class diagram. The entities Pool, Bet and Pick hold value objects. A Pool holds its Decider as a UserSummary and its Memberships, a Bet holds its Outcomes and at most one Resolution, and a Pick holds one answer. The Pool returns NewBet and PoolChanges for the repository to save. A Score is counted from Picks, with the result that their Bet gives, and a LeaderboardEntry holds one Score.](../diagrams/3/value-objects.svg)

*The main value objects, in green, and the entities that hold or return them, in
grey. A filled diamond means that the entity holds the value.*
[PlantUML source](../diagrams/3/value-objects.puml)

### Consequences and alternatives

**Advantages.**

- *An answer is always of one kind.* A Pick holds a `ChoiceAnswer` or a
  `TextAnswer`, each with only the field that its kind needs. A choice is correct
  when it [equals](https://github.com/MESW-LES-2627/les-project-group-8/blob/21897c63b000aa5e70b4356d22e8e9fc7ee457ca/backend/pools/answers.py#L133-L136) a `ChoiceAnswer`
  with the winning Outcome, whichever object holds it.
- *Rules have a place outside the root.* Many rules of the Pool ask who is a
  Member, and the Leaderboard asks who left. `Memberships` answers both, so the
  Pool does not search the list itself.
- *A Score cannot be changed from outside.* `LeaderboardEntry` once had wins,
  losses and a rank that the service filled in
  ([§6.2](6-code-smells.md#62-data-class--pool-bet-and-leaderboardentry)). Now
  counting a result returns a new `Score`, and an entry has its rank from the
  start.

**Disadvantages.**

- *Two values are close to entities.* An `Outcome` has an id, because a Pick and
  a Resolution must say which one they mean. We still treat it as a value because
  we never follow one through a change. Editing the Outcomes of a Bet
  [replaces them all](https://github.com/MESW-LES-2627/les-project-group-8/blob/21897c63b000aa5e70b4356d22e8e9fc7ee457ca/backend/pools/repository.py#L410-L418), and only
  while the Bet has no Picks. A `Membership` does move from requested to Member.
  We treat it as a value too, because nothing stores a reference to it. Its Pool
  and its User already say which one it is, and approving it returns a new value
  instead of changing the old one.
- *A value does not check itself.* Code can build a `TextAnswer` with an empty
  text. It is the [strategy](https://github.com/MESW-LES-2627/les-project-group-8/blob/21897c63b000aa5e70b4356d22e8e9fc7ee457ca/backend/pools/answers.py#L148-L150) that trims
  and checks the text before it builds one, so any new code that takes an answer
  must go through it.
- *The same fields are in several classes.* A Pool's name, description, deadline,
  listing, Pick lock, visibility and reveal time are in `Pool`, `PoolInput`,
  `NewPool` and `PoolChanges`. Each class means something different, from what
  was sent to what is saved, but the Pick visibility of US48 had to be
  [added to all four](https://github.com/MESW-LES-2627/les-project-group-8/commit/a01603e02c5180adece12fff66e04b41092d1366).

**Alternatives.**

- *Plain fields*, as they come from the database. There would be fewer classes,
  but a Pick in memory could hold both kinds of answer, or none, until the
  database refused it.
- *Objects with an id.* A Membership could have its own id and change in place.
  The id would add nothing, because the database allows only one for each User in
  a Pool, and a rule that approved a request would change the loaded Pool before
  anything was saved.
- *Values that check themselves when created.* This would suit `TextAnswer`,
  whose rule needs nothing else. Other rules need the Bet or the clock, such as
  an Outcome of this Bet or a deadline in the future. We keep both kinds of check
  together, with the Pool and the strategies, instead of splitting them.

## 5.8. Entities — what makes a User, Pool, Bet or Pick the same thing

The code below is [`22e7dbf`](https://github.com/MESW-LES-2627/les-project-group-8/tree/22e7dbfb61da7dbf8dd7e7088ccd0fab94a2d5c3) (22 December 2026).

### Problem in context

**History.** In Iteration 0 the backend
[gave each User an id of its own](https://github.com/MESW-LES-2627/les-project-group-8/blob/c793644e8399a610932c95eeda9da9e724d42832/backend/users/service.py#L17-L21),
and whoever created a Pool
[named its Creator in the request](https://github.com/MESW-LES-2627/les-project-group-8/blob/e6a8d6299c568fca5d5a421a1ad8dc6571208a71/backend/pools/service.py#L24-L33).
Sign-up arrived on 3 November 2026. Since then a User has the id of their Account,
and [the Creator is the User who is logged in](https://github.com/MESW-LES-2627/les-project-group-8/commit/b32261d56d0572fd2fb944e05407e28e30b40b2f).
Bets got an identity in the same week, when a Pool began to hold several of them
([ADR 0004](../adr/0004-pools-contain-bets.md)).

A Pool is renamed, its deadline moves and it closes. A User changes their name. A
Pick gets a new answer. For the rest of the app each of them is still the same
thing, and three facts made that hard to keep.

- *Attributes do not tell them apart.* Two Users may have the same name, and so
  may two Pools.
- *One thing appears in many forms.* A person is an Account in Supabase Auth, a
  row in `users`, a `User` in the backend, a `UserSummary` in each Pool and the
  author of each Pick. Every request builds these objects again from the database.
- *A mistaken identity does not look like an error.* Until sign-up arrived, any
  request could create a Pool in the name of another User, and that Pool looked
  like any other.

### The pattern: selection and implementation

**Pattern and rationale.** We use Entities (Eric Evans, *Domain-Driven Design
Reference*, 2015, Part II, p. 11). Evans describes objects that are defined by a
thread of identity, which runs through time and often across different
representations, while their attributes may change. Mistaking one for another can
corrupt data. He asks us to make identity primary in the class, to keep the class
simple, to define how each object is told apart, and to say in the model what it
means to be the same thing. For us that is the following.

| Entity | What makes it the same thing | Where its id comes from |
| --- | --- | --- |
| [`User`](https://github.com/MESW-LES-2627/les-project-group-8/blob/22e7dbfb61da7dbf8dd7e7088ccd0fab94a2d5c3/backend/users/models.py#L6-L10) | One person with an Account. Each Account has exactly one User ([glossary](https://github.com/MESW-LES-2627/les-project-group-8/blob/22e7dbfb61da7dbf8dd7e7088ccd0fab94a2d5c3/GLOSSARY.md#L13-L14)). | Supabase Auth. [A trigger](https://github.com/MESW-LES-2627/les-project-group-8/blob/22e7dbfb61da7dbf8dd7e7088ccd0fab94a2d5c3/backend/migrations/003a_create_user_on_signup.sql#L21-L43) creates the User with the Account's id, and [a foreign key](https://github.com/MESW-LES-2627/les-project-group-8/blob/22e7dbfb61da7dbf8dd7e7088ccd0fab94a2d5c3/backend/migrations/003b_remove_guest_user.sql#L27-L32) ties the two. |
| [`Pool`](https://github.com/MESW-LES-2627/les-project-group-8/blob/22e7dbfb61da7dbf8dd7e7088ccd0fab94a2d5c3/backend/pools/models.py#L305-L318) | The container that its Creator made, whatever its name, times or Members. | [Postgres generates it](https://github.com/MESW-LES-2627/les-project-group-8/blob/22e7dbfb61da7dbf8dd7e7088ccd0fab94a2d5c3/backend/migrations/001_init.sql#L7-L8). |
| [`Bet`](https://github.com/MESW-LES-2627/les-project-group-8/blob/22e7dbfb61da7dbf8dd7e7088ccd0fab94a2d5c3/backend/pools/models.py#L267-L276) | One thing to answer in one Pool, even if its statement or Outcomes are edited. | [Postgres generates it](https://github.com/MESW-LES-2627/les-project-group-8/blob/22e7dbfb61da7dbf8dd7e7088ccd0fab94a2d5c3/backend/migrations/20261104210948_pool_contains_bets.sql#L11-L13). |
| [`Pick`](https://github.com/MESW-LES-2627/les-project-group-8/blob/22e7dbfb61da7dbf8dd7e7088ccd0fab94a2d5c3/backend/picks/models.py#L10-L19) | One User's answer to one Bet, until it is withdrawn or deleted, whatever the answer. There is [at most one](https://github.com/MESW-LES-2627/les-project-group-8/blob/22e7dbfb61da7dbf8dd7e7088ccd0fab94a2d5c3/backend/migrations/20261104210948_pool_contains_bets.sql#L39-L41) at a time. | [Postgres generates it](https://github.com/MESW-LES-2627/les-project-group-8/blob/22e7dbfb61da7dbf8dd7e7088ccd0fab94a2d5c3/backend/migrations/001_init.sql#L24-L25). |

**Mapping to the implementation.**

| In Evans | Here | How it works |
| --- | --- | --- |
| Identity is primary, in a simple class | `User` and `Pick` | Both are an id and a few fields. What depends on who is looking at a Pick, such as whether its author has left the Pool, is in a separate value, [`VisiblePick`](https://github.com/MESW-LES-2627/les-project-group-8/blob/22e7dbfb61da7dbf8dd7e7088ccd0fab94a2d5c3/backend/picks/models.py#L22-L33). `Pool` and `Bet` also carry the rules of their aggregate ([§5.5](#55-aggregates--deciding-which-objects-must-change-together)). |
| Told apart whatever its form | [`find_bet`](https://github.com/MESW-LES-2627/les-project-group-8/blob/22e7dbfb61da7dbf8dd7e7088ccd0fab94a2d5c3/backend/pools/models.py#L387-L388), [`require_creator`](https://github.com/MESW-LES-2627/les-project-group-8/blob/22e7dbfb61da7dbf8dd7e7088ccd0fab94a2d5c3/backend/pools/models.py#L133-L135) | Rules compare ids, never names or whole objects. |
| Continuity through change | [`Bet.resolve`](https://github.com/MESW-LES-2627/les-project-group-8/blob/22e7dbfb61da7dbf8dd7e7088ccd0fab94a2d5c3/backend/pools/models.py#L296-L302) | It returns a second object with the Resolution. Both have the same id, so both are the same Bet. |
| Matching by attributes | [`create_or_replace`](https://github.com/MESW-LES-2627/les-project-group-8/blob/22e7dbfb61da7dbf8dd7e7088ccd0fab94a2d5c3/backend/picks/repository.py#L131-L142) | A new answer is matched by its Bet and User. It updates the row that is there, so the Pick keeps its id. |
| Identification from outside | [`TokenVerifier.user_id`](https://github.com/MESW-LES-2627/les-project-group-8/blob/22e7dbfb61da7dbf8dd7e7088ccd0fab94a2d5c3/backend/shared/auth.py#L53-L66), [`login_required`](https://github.com/MESW-LES-2627/les-project-group-8/blob/22e7dbfb61da7dbf8dd7e7088ccd0fab94a2d5c3/backend/shared/auth.py#L69-L84) | The User who acts is loaded with the id in their access token. |

**Why a Pick is an entity, and an Outcome or a Membership is not.** We ask two
questions. Does it change while it stays the same thing, and does something else
store a reference to it? Picks and Resolutions refer to an Outcome, but it never
changes, because editing a Bet replaces its Outcomes. A Membership changes from
requested to Member, but nothing stores a reference to it
([§5.7](#57-value-objects--describing-answers-results-and-references-without-identity)).
A Pick meets both. Its answer can change, and the Resolution of a text Bet
[judges it by its id](https://github.com/MESW-LES-2627/les-project-group-8/blob/22e7dbfb61da7dbf8dd7e7088ccd0fab94a2d5c3/backend/pools/answers.py#L164-L167). It also stays
when its User leaves the Pool ([ADR 0008](../adr/0008-picks-outlive-membership.md)).

**Illustration:**

![One User across their representations. An Account in Supabase Auth and the User share an id, set by a trigger. The access token carries that id, and the login guard loads the User with it. A Pool holds the User as a UserSummary, directly as the Decider and inside its Memberships. A Pick and a Score hold the User.](../diagrams/3/entities.svg)

*One User in their main forms, which all carry the same id. Supabase Auth is in
orange, entities in grey and dark green, and value objects in light green.*
[PlantUML source](../diagrams/3/entities.puml)

### Consequences and alternatives

**Advantages.**

- *A User can change their name in one place.* It is one row in `users`. Pools and
  Picks refer to the id, and each read
  [joins `users`](https://github.com/MESW-LES-2627/les-project-group-8/blob/22e7dbfb61da7dbf8dd7e7088ccd0fab94a2d5c3/backend/picks/repository.py#L25-L31), so they show the
  new name at once.
- *Changing an answer keeps the Pick.* There is no older Pick to remove, and the
  database refuses a second one whatever the code does.
- *A request cannot choose who acts.* The Creator of a Pool and the author of a
  Pick come from the token, and a body that names a User
  [is refused](https://github.com/MESW-LES-2627/les-project-group-8/blob/22e7dbfb61da7dbf8dd7e7088ccd0fab94a2d5c3/backend/pools/requests.py#L100-L107).

**Disadvantages.**

- *Python compares every field.* That is what `==` does on a dataclass, which is
  right for a value and wrong for an entity. The `User`
  [inside a Pick](https://github.com/MESW-LES-2627/les-project-group-8/blob/22e7dbfb61da7dbf8dd7e7088ccd0fab94a2d5c3/backend/picks/repository.py#L146-L155) is loaded without
  their settings, so it can differ from the same `User` loaded by the login guard.
  We compare ids, but nothing in the classes makes us do it. We keep the default `==` because
  tests use it to check that a refused request
  [left the whole Pool unchanged](https://github.com/MESW-LES-2627/les-project-group-8/blob/22e7dbfb61da7dbf8dd7e7088ccd0fab94a2d5c3/backend/tests/acceptance/test_us17_resolve_bet.py#L82-L89).
- *A User depends on Supabase Auth.* Nobody can be a User without an Account, and
  the backend never creates a User itself. Leaving Supabase Auth would mean moving every
  Account without changing its id.

**Alternatives.**

- *Identify Users by name or email.* Names are not unique, and the email belongs to
  the Account, which the glossary keeps apart from the User.
- *Keep an id of our own for each User*, as in Iteration 0. It would not depend on
  Supabase, but each User would have two ids, and every request would have to
  translate one into the other.
- *Identify a Pick by its Bet and User.* The pair is already unique, and it is how
  a new answer finds its Pick. But [withdrawing](https://github.com/MESW-LES-2627/les-project-group-8/blob/22e7dbfb61da7dbf8dd7e7088ccd0fab94a2d5c3/backend/picks/repository.py#L50-L55)
  deletes a Pick, and a User who then answers again has made a new one. With the
  pair alone, both would look like the same Pick.

## 5.9. Gateway — one door from the page server to Flask

The code below is [`b5374ef`](https://github.com/MESW-LES-2627/les-project-group-8/tree/b5374ef20b5a8b91c0e1ff021de11d177abb2e90) (22 December 2026).

Sources:

1. Martin Fowler, [Gateway](https://martinfowler.com/eaaCatalog/gateway.html), catalog of *Patterns of Enterprise Application Architecture*, 5 March 2003.
2. Martin Fowler, [Gateway](https://martinfowler.com/articles/gateway-pattern.html), 10 August 2021: sections "How it Works", "When to Use It", "Further Reading", "Example: Simple Function (TypeScript)" and "Example: Using a replaceable connection (TypeScript)".
3. Refactoring.Guru, [Facade](https://refactoring.guru/design-patterns/facade).

### Problem in context

**History.** The module
[began on 21 October 2026](https://github.com/MESW-LES-2627/les-project-group-8/blob/95c83cd9a7d38a1ae37c631aff38bad4b761a514/frontend/src/lib/server/api.ts#L24-L71)
with two operations, and
[the access token](https://github.com/MESW-LES-2627/les-project-group-8/commit/e916c58ec5c97ff742b06cf8f43329bf5ae35349) came with
sign-up on 3 November. The Iteration 4 version of this report called it a Facade.
The alternatives below say why we changed the name.

[The browser never calls Flask](https://github.com/MESW-LES-2627/les-project-group-8/blob/b5374ef20b5a8b91c0e1ff021de11d177abb2e90/frontend/src/env.ts#L4-L6). The SvelteKit
page server calls it over HTTP, and every call has to deal with the same details.

- *How to reach Flask.* The base URL, the JSON headers, and a time limit so that a
  slow backend does not hold the page.
- *Who is asking.* The access token of the logged-in Account, which Flask verifies
  ([ADR 0001](../adr/0001-verify-supabase-tokens-locally.md)).
- *What went wrong.* Flask may be out of reach, or it may refuse the request with a
  status and an `{error}` message.
- *Where each operation is.* Its path, its method, and the ids encoded in the URL.

Nine route files need data from Flask. If each handled these details, a change in
how Flask is called could touch all nine.

### The pattern: selection and implementation

**Pattern and rationale.** We use a Gateway, which encapsulates access to an
external system [1]. Fowler describes it as a single point that the rest of the code
talks to. Its interface is in our own terms, and it translates them to the terms of
the external system [2]. When that system is remote, he adds a connection, a
separate part that takes care of the remote call [2].

Flask is our own code, but for the frontend it is an external system, a separate
application that it reaches only over HTTP. Fowler counts libraries, databases and
files as external systems too [2]. He defines a Gateway as an object [1], and also
shows one that is a function [2]. Ours is a TypeScript module,
[`lib/server/api.ts`](https://github.com/MESW-LES-2627/les-project-group-8/blob/b5374ef20b5a8b91c0e1ff021de11d177abb2e90/frontend/src/lib/server/api.ts), and its exported
functions are the interface.

**Mapping to the implementation.**

| In Fowler | Here | How it works |
| --- | --- | --- |
| Gateway [1], [2] | The [31 operations](https://github.com/MESW-LES-2627/les-project-group-8/blob/b5374ef20b5a8b91c0e1ff021de11d177abb2e90/frontend/src/lib/server/api.ts#L93-L328), from `listPools` to `withdrawPick` | Each one is named for what a page needs and makes one request. [`requestToJoin`](https://github.com/MESW-LES-2627/les-project-group-8/blob/b5374ef20b5a8b91c0e1ff021de11d177abb2e90/frontend/src/lib/server/api.ts#L117-L120) becomes a `POST` to the Pool's requests. |
| Translating the result [2] | [`listPicks`](https://github.com/MESW-LES-2627/les-project-group-8/blob/b5374ef20b5a8b91c0e1ff021de11d177abb2e90/frontend/src/lib/server/api.ts#L299-L309), [`ApiError`](https://github.com/MESW-LES-2627/les-project-group-8/blob/b5374ef20b5a8b91c0e1ff021de11d177abb2e90/frontend/src/lib/server/api.ts#L9-L25) | `listPicks` returns the list without the object that Flask wraps it in. A refusal becomes an `ApiError`. Its `noUser` says that the Account has no User, which Flask tells only in the text of the message. |
| Connection [2] | [`request`](https://github.com/MESW-LES-2627/les-project-group-8/blob/b5374ef20b5a8b91c0e1ff021de11d177abb2e90/frontend/src/lib/server/api.ts#L43-L91) and [`apiBase`](https://github.com/MESW-LES-2627/les-project-group-8/blob/b5374ef20b5a8b91c0e1ff021de11d177abb2e90/frontend/src/lib/server/api.ts#L27-L33), private to the module | They set the URL, the headers, the token and the 15-second limit, call `fetch`, and read the answer. Unlike Fowler's connection, ours also turns a refusal into an `ApiError`, and a test cannot replace it. |
| External system [2] | Flask's REST API | It does not know the gateway exists. |
| Clients [2] | Nine route files, and helpers such as [`submitFormAction`](https://github.com/MESW-LES-2627/les-project-group-8/blob/b5374ef20b5a8b91c0e1ff021de11d177abb2e90/frontend/src/lib/server/form-action.ts#L15-L44) | They import operations and `ApiError`, and none of them calls Flask directly. That is a convention, and nothing in the code enforces it. |

**What stays out of the gateway.** Fowler asks for only translation in a gateway, and
for any logic built on it to stay in its clients [2]. We split the work that way. The
gateway says that Flask refused a call, and the page decides what to show.

**Illustration:**

![The Gateway in the frontend. The Pool page, eight more route files and helpers such as submitFormAction are clients. They call the operations of lib/server/api.ts and catch its ApiError. The operations use the connection, made of request and apiBase, which sends HTTP requests to Flask's REST API. The User search in the browser calls the app's own /users route, which is one of the clients.](../diagrams/3/gateway.svg)

*Clients are in blue, the gateway and its connection in green, and Flask in orange.
The User search runs in the browser, so it goes through a route of our own.*
[PlantUML source](../diagrams/3/gateway.puml)

### Consequences and alternatives

**Advantages.**

- *How Flask is called is written once.* Since the end of Iteration 3 the gateway
  went from 11 operations to 31. In that time `request` only gained the `DELETE`
  method and [lost some debug logging](https://github.com/MESW-LES-2627/les-project-group-8/commit/bb1ece8d0236c3b88a57242a0a4b3c95c334428c).
- *Pages read in the terms of the domain.* The Pool page
  [asks to join, cancels a request or leaves](https://github.com/MESW-LES-2627/les-project-group-8/blob/b5374ef20b5a8b91c0e1ff021de11d177abb2e90/frontend/src/routes/pools/%5Bid%5D/+page.server.ts#L222-L227),
  and knows no path or method.
- *Route tests need no HTTP.* Six test files replace the operations. The one for the
  Pool page
  [makes `getPool` fail with a 401](https://github.com/MESW-LES-2627/les-project-group-8/blob/b5374ef20b5a8b91c0e1ff021de11d177abb2e90/frontend/src/routes/pools/%5Bid%5D/page.server.test.ts#L90-L97)
  to check an expired session.

**Disadvantages.**

- *One file knows the whole API.* Every story that adds an endpoint edits it. The
  types it uses, in [`lib/types.ts`](https://github.com/MESW-LES-2627/les-project-group-8/blob/b5374ef20b5a8b91c0e1ff021de11d177abb2e90/frontend/src/lib/types.ts), are written
  by hand to match the [OpenAPI file](../openapi.yaml), and no tool compares the two.
- *A renamed field reaches the pages.* Fowler leaves it to each team to translate the
  external vocabulary or to use it as it is [2]. We use it as it is, because frontend
  and backend share one [glossary](https://github.com/MESW-LES-2627/les-project-group-8/blob/b5374ef20b5a8b91c0e1ff021de11d177abb2e90/GLOSSARY.md), and a story that changes the
  API [agrees on its types first](https://github.com/MESW-LES-2627/les-project-group-8/blob/b5374ef20b5a8b91c0e1ff021de11d177abb2e90/docs/agents/issue-tracker.md#L76). Turning
  `lock_at` into `lockAt` would add a second set of types and no new meaning. The cost
  is that renaming a field in the API also changes the pages and components that read
  it.
- *The gateway itself is tested only end to end.* Route tests replace its operations,
  so they never run its paths or its connection. Fowler advises some tests that
  replace only the connection [2]. We
  [cover `lib/server` with the end-to-end tests](https://github.com/MESW-LES-2627/les-project-group-8/blob/b5374ef20b5a8b91c0e1ff021de11d177abb2e90/docs/testing.md#L51)
  instead, which run against a real Flask but find a wrong path later than a unit
  test would.
- *Pages still read HTTP statuses.* `ApiError` keeps the status, and clients compare
  it with 401, 403 or 404. Errors named after the domain would hide the numbers, but
  each page would still need its own answer. One asks the visitor to log in, and
  another shows a 404 page. What forms have in common is in `submitFormAction`
  ([§6.10](6-code-smells.md#610-duplicate-code--repeated-action-session-and-error-handling-on-the-pool-page)).

**Alternatives.**

- *Call `fetch` in each route.* There would be no module to maintain, which is enough
  for one or two calls. With nine route files, the token, the time limit and the
  error format would be repeated, and route tests would have to fake HTTP responses.
- *A Facade.* It also puts a simple interface in front of something complex [3]. But
  it works with a subsystem of many objects [3], and each of our operations makes a
  single request. Fowler adds that a Facade is usually written by the author of the
  service for general use, and a Gateway by the client for its own use [2]. Ours is
  the second case.
- *An Adapter.* Fowler calls it the closest of the Gang of Four patterns [2]. But an
  Adapter matches two interfaces that already exist, and we defined the interface of
  the gateway while wrapping Flask.
- *One gateway per backend module.* The files would be smaller. But the Pool page
  imports 14 operations from all five modules, so it would import five gateways, and
  they would still share one connection.
- *Generate the client from the OpenAPI file.* Paths and types would always match that
  file. It needs a build step, and the file is written by hand too, so a mistake in
  it would reach the client.

## 5.10. Side-Effect-Free Functions — the Pool decides, the repository writes

The code below is [`b195b03`](https://github.com/MESW-LES-2627/les-project-group-8/tree/b195b034a5567e1fe556f3320d350d11a571e18e) (23 December 2026).

### Problem in context

**History.** In Iteration 3 one service method
[checked the rules of a Pick and saved it](https://github.com/MESW-LES-2627/les-project-group-8/blob/1f5ddc275f6cddc347e08b5c278a4203b8b9eae8/backend/picks/service.py#L63-L88).
On 3 December 2026 the Pool's methods
[began to return what to save](https://github.com/MESW-LES-2627/les-project-group-8/commit/c19396f7c2e0615b50e1194b9576b63c568adafd), and
[scoring followed](https://github.com/MESW-LES-2627/les-project-group-8/commit/81cea7d828b989ebabc506389b2c8e29dce9e271) two days later.
From 6 to 15 December `Bet.resolve`
[changed the Bet in place](https://github.com/MESW-LES-2627/les-project-group-8/commit/232377afd8229e2fc095c6ec842c3baa9a766341). In our
tests that also changed the stored Bet before the save, which was then refused. Now it
[returns a resolved copy](https://github.com/MESW-LES-2627/les-project-group-8/commit/409466d8a3169cd5a6f7b57be460ef7094e9d975), and
`Pool` and `Bet` are [immutable again](https://github.com/MESW-LES-2627/les-project-group-8/commit/5ffcf4a7c35f329b9aa1efeffc35c42bb9d740d3).

The rules of one request combine. When the Creator edits a Pool, the result depends on
who is asking, on the phase of the Pool, on the new deadline against the Pick lock, and
on which Bets are already revealed. Two needs make this harder.

- *We ask about a Pool that does not exist yet.* To know whether an edit would hide a
  revealed Bet, we have to compare the Pool with the edited one.
- *Results are built from other results.* A Record counts Pool wins. Those come from a
  Leaderboard, which comes from Scores, which come from Picks.

If asking a question changed the Pool, there would be no original left to compare the
edit with, and a result could depend on what was asked before it. The caller would have
to read the code of every rule to use them safely.

### The pattern: selection and implementation

**Pattern and rationale.** We use Side-Effect-Free Functions (Eric Evans,
*Domain-Driven Design Reference*, 2015, Part III, p. 21). Evans says that when rules or
calculations combine, a developer has to understand an operation and everything it
calls to predict its result. He asks us to put as much of the logic as possible into
functions, operations that return a result with no observable side effects. Commands,
the operations that change state, are kept apart and very simple.

Here the Pool decides and the repository writes. A method of the Pool returns what
should change as a new object, and the service gives that object to a command. The
layers of [§5.4](#54-layered-architecture--separating-business-rules-from-http-and-storage)
say where the code lives, and the aggregate of
[§5.5](#55-aggregates--deciding-which-objects-must-change-together) says what changes
together. Neither stops the Pool, an entity, from changing itself. This pattern is our
decision that it does not, and none of its 36 public methods changes it.

**Mapping to the implementation.**

| In Evans | Here | How it works |
| --- | --- | --- |
| Functions that decide | [`changes_from`](https://github.com/MESW-LES-2627/les-project-group-8/blob/b195b034a5567e1fe556f3320d350d11a571e18e/backend/pools/models.py#L392-L427), [`add_bet`](https://github.com/MESW-LES-2627/les-project-group-8/blob/b195b034a5567e1fe556f3320d350d11a571e18e/backend/pools/models.py#L355-L359), [`answer`](https://github.com/MESW-LES-2627/les-project-group-8/blob/b195b034a5567e1fe556f3320d350d11a571e18e/backend/pools/models.py#L555-L557), [`resolve`](https://github.com/MESW-LES-2627/les-project-group-8/blob/b195b034a5567e1fe556f3320d350d11a571e18e/backend/pools/models.py#L580-L595) | They check the rules and return what to save, such as a `PoolChanges` or a `NewBet`, or they raise. |
| Functions that only check | [`require_deletion`](https://github.com/MESW-LES-2627/les-project-group-8/blob/b195b034a5567e1fe556f3320d350d11a571e18e/backend/pools/models.py#L387-L390), [`leave`](https://github.com/MESW-LES-2627/les-project-group-8/blob/b195b034a5567e1fe556f3320d350d11a571e18e/backend/pools/models.py#L548-L553) | They raise when a rule forbids the change. The command needs only ids, so they return nothing. |
| Compositions of calculations | [`count_scores`](https://github.com/MESW-LES-2627/les-project-group-8/blob/b195b034a5567e1fe556f3320d350d11a571e18e/backend/scores/models.py#L28-L37), [`leaderboard`](https://github.com/MESW-LES-2627/les-project-group-8/blob/b195b034a5567e1fe556f3320d350d11a571e18e/backend/scores/models.py#L47-L54), [`UserRecord.of`](https://github.com/MESW-LES-2627/les-project-group-8/blob/b195b034a5567e1fe556f3320d350d11a571e18e/backend/scores/models.py#L98-L109) | Each one builds new objects from its arguments. |
| No observable side effects | [`Bet`](https://github.com/MESW-LES-2627/les-project-group-8/blob/b195b034a5567e1fe556f3320d350d11a571e18e/backend/pools/models.py#L221-L231) and [`Pool`](https://github.com/MESW-LES-2627/les-project-group-8/blob/b195b034a5567e1fe556f3320d350d11a571e18e/backend/pools/models.py#L273-L286) are frozen | Python refuses to assign to their fields. The time comes in as `now` ([§5.3](#53-dependency-injection--choosing-each-services-collaborators-in-one-place)), so a function does not read the clock. |
| Commands | [`update_pool`](https://github.com/MESW-LES-2627/les-project-group-8/blob/b195b034a5567e1fe556f3320d350d11a571e18e/backend/pools/repository.py#L227-L250), [`create_or_replace`](https://github.com/MESW-LES-2627/les-project-group-8/blob/b195b034a5567e1fe556f3320d350d11a571e18e/backend/picks/repository.py#L68-L81) | The repositories save what the functions decided. |
| Logic in value objects | [`Score.counting`](https://github.com/MESW-LES-2627/les-project-group-8/blob/b195b034a5567e1fe556f3320d350d11a571e18e/backend/scores/models.py#L20-L25) | It returns the next Score and leaves this one as it was ([§5.7](#57-value-objects--describing-answers-results-and-references-without-identity)). |

`resolve` needs one thing the Pool does not have, the text Picks to judge. It receives
a function that reads them, so its result also depends on the database, but it still
changes nothing.

The service locks the Pool before it reads it
([§5.5](#55-aggregates--deciding-which-objects-must-change-together)), so no other request
can make a function's answer false before the command runs.

**Illustration:**

![Editing a Pool. PoolService calls the function changes_from on the Pool, which returns a PoolChanges. It then gives the PoolChanges to the command update_pool of the repository, which writes it.](../diagrams/3/side-effect-free-functions.svg)

*Editing a Pool. The Pool and the value its function returns are in green, the command
in orange and the service in blue.*
[PlantUML source](../diagrams/3/side-effect-free-functions.puml)

### Consequences and alternatives

**Advantages.**

- *An edit can be tried before it is made.* `changes_from`
  [builds the edited Pool](https://github.com/MESW-LES-2627/les-project-group-8/blob/b195b034a5567e1fe556f3320d350d11a571e18e/backend/pools/models.py#L416-L418) and asks both
  which Bets are revealed. The Pool that was read stays as it was.
- *The commands are simple.* [`update_pool`](https://github.com/MESW-LES-2627/les-project-group-8/blob/b195b034a5567e1fe556f3320d350d11a571e18e/backend/pools/repository.py#L227-L250) writes the
  fields that `PoolChanges` sets and checks no rule. Until [`b195b03`](https://github.com/MESW-LES-2627/les-project-group-8/commit/b195b034a5567e1fe556f3320d350d11a571e18e) the Pool was
  read without a lock, so the command repeated rules in SQL. When it refused an edit, the
  service [asked the function again](https://github.com/MESW-LES-2627/les-project-group-8/blob/5ffcf4a7c35f329b9aa1efeffc35c42bb9d740d3/backend/pools/service.py#L172-L182)
  to find the reason.
- *Calculations are reused.* [A Pool win](https://github.com/MESW-LES-2627/les-project-group-8/blob/b195b034a5567e1fe556f3320d350d11a571e18e/backend/scores/models.py#L112-L114) is
  a first place in the same `leaderboard` that the Pool page shows.
- *Tests can compare before and after.* The fake repository used to change the stored
  Pools in place, so some tests compared a Pool with itself. With both classes immutable,
  a deliberate bug that saves a refused Resolution fails five more test cases than before.

**Disadvantages.**

- *A function cannot tell that its Pool is out of date.* It decides from the object it
  gets. If a service read the Pool without the lock, the answer would look the same, and
  the command would save it.
- *Our commands return data.* Evans wants a command to return no domain information. Most
  of ours return the saved object, so that a response can show what Postgres created, such
  as the id of a Pick.
- *Some names promise more than they do.* `leave` and `remove` only check that a Member
  may leave or be removed. If a service forgot the command, nothing would change and no
  error would say so.
- *Every input is a parameter.* Of the Pool's 36 public methods, 23 receive `now`, and
  `resolve` takes five arguments.

**Alternatives.**

- *The Pool changes itself and is saved whole.* `close_picking` would set the deadline,
  and there would be no `PoolChanges`. But the repository would have to find out what
  changed, or write every field.
- *Each service checks and writes*, as in Iteration 3. There are fewer classes, but
  nobody can ask what a request may do without also saving it. Separating the two inside
  the service would already be this pattern, with the rules still spread over the services
  ([§6.2](6-code-smells.md#62-data-class--pool-bet-and-leaderboardentry)).
