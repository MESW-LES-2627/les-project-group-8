# Design Report — PoolWithFriends

[Iteration 0](#iteration-0) · [Iteration 1](#iteration-1) · [Iteration 2](#iteration-2) · [Iteration 3](#iteration-3)

## Iteration 0

### 1. Project overview

PoolWithFriends helps groups of friends run prediction competitions around any
event without money. Organizers define the competition and record results.
Participants submit answers and compare their performance. The system brings
setup, participation, deadlines and results together instead of requiring the
group to coordinate them manually. See the [Iteration 0 vision](iterations/0/i00.d001-vision.md).

The design explores both one-off and recurring competitions, reusable Templates
and different answer types.
The technical boundary is a SvelteKit web application, a Flask API and Supabase
for persistence, with reminders represented as planned functionality.

### 2. Domain discovery and modeling

#### 2.1. EventStorming results

![Iteration 0 EventStorming board](diagrams/0/Prediction-Pools-EventStorming-aligned.drawio.png)

[Open the full-resolution board](diagrams/0/Prediction-Pools-EventStorming-aligned.drawio.png)

The board follows account creation, Pool authoring, invitations and participation,
answer submission, deadlines and result recording through to calculated scores.
Commands such as creating a Pool or submitting an answer lead to domain events.
User, Organizer, Participant and System labels identify who initiates them.
Aggregate labels group responsibilities around Pool, Template, Participation,
Question, Prediction and Result.

The important discoveries are:

- Competition authoring and participation have different responsibilities. A
  participant's answer belongs to a particular question within the competition.
- A Template supplies copied structure, allowing a new Pool to evolve independently.
- Rounds group questions under a deadline. Reaching that deadline initiates locking
  answers, separating prediction time from result recording.
- Recording or correcting a result feeds score calculation and updates to
  leaderboards and statistics. These follow-on policies explain why reporting
  depends on answers and results rather than owning them.

#### 2.2. Domain model

![Iteration 0 domain model](diagrams/0/DomainModel.png)

[PlantUML source](diagrams/0/DomainModel.puml)

The conceptual model describes Pools, Rounds, Questions, Outcomes and Predictions,
together with Participation, Templates, Results, Leaderboards and Statistics.
Participation connects a User to a Pool, with one participation per User and Pool
and at most one Prediction per participation and Question. Organizer and
participant are roles, so the organizer can also participate.

A Round belongs to a Pool or a Template, never both. Template-based creation
copies its structure into the Pool. Question specializations distinguish answer
formats. The relationships to Outcomes allow selection-based answers, while
numerical and text values support the other formats. Results and Predictions
feed derived rankings and statistics.

### 3. High-level architecture

![Iteration 0 component diagram](diagrams/0/components.svg)

[PlantUML source](diagrams/0/components.puml)

The Web UI handles user interaction. SvelteKit server actions and page data form
the Web Application component, which calls the Flask REST API over HTTP/JSON.
The API owns application behavior and accesses Supabase's Data API and PostgreSQL.
The notification component represents planned reminders, not an implemented service.

## Iteration 1

### 1. Project overview

The product remains a zero-money prediction application for friends and
organizers. The [Iteration 1 vision](iterations/1/i01.d001-vision.md) describes
the complete product. The [MVP](iterations/1/i01.d002-mvp.md) narrows the delivery
scope. Pool authoring and participant answers are separate responsibilities in
the Flask modular monolith. The implemented Pool has a shared deadline, while
multiple Rounds remain a future change.

### 2. Domain discovery and modeling

#### 2.1. Domain model

![Iteration 1 domain model](diagrams/1/DomainModel.png)

[PlantUML source](diagrams/1/DomainModel.puml)

Question becomes **Bet**, and Prediction becomes **Pick**, including related
operations and labels. Outcome remains a possible answer to a Bet. A Pick records
a participant's answer. The structure and relationships remain unchanged,
including Participation, Round ownership and the answer-format specializations.

### 3. High-level architecture

![Iteration 1 component diagram](diagrams/1/components.svg)

[PlantUML source](diagrams/1/components.puml)

The component diagram is unchanged. The vocabulary change and the proposal below
fit within the existing components; notifications remain planned.

### 4. Future change scenarios: coupling, cohesion, and design decisions

#### 4.1. Scenario 1 — Multiple Rounds and the interaction between Pools and Picks

**First documented:** 2026-11-08. (commit 207e0cb)

##### Change scenario and design context

The application has two related domain areas: **managing competitions** and **recording participants' Picks**. Pool management defines a Pool, its Bets, their possible Outcomes and the deadline for accepting answers. Participation records each User's Pick for a Bet and allows them to change it while answering is open. These responsibilities are implemented in the `pools` and `picks` modules, coordinated by PoolService and PickService within the same Flask application.

In this iteration, every Bet in a Pool shares one deadline. When someone submits a Pick,
PickService asks PoolService for the whole Pool. It then finds the Bet, checks
whether the Pool is open and the Bet is unresolved, and verifies that the chosen
Outcome belongs to that Bet. Although the services are separate, PickService
therefore knows the Pool's internal structure and applies rules belonging to
pool management.

We chose [US29](iterations/1/i01.d003-user-stories.md#us29-organize-multiple-rounds-in-a-pool--later) from the detailed requirements linked by the [MVP](iterations/1/i01.d002-mvp.md). Rounds divide a Pool into named stages, each containing its own Bets and deadline. This lets the organizer keep recurring events within one competition instead of creating a separate Pool each time. For example, a Pool covering a TV show's season could have a Round for each episode, grouping the Bets about that episode. Earlier Picks and results remain part of the same Pool as new Rounds are added. One Round could close while another still accepts Picks. Adding this feature would make the existing dependency more complex: PickService would otherwise need to understand the new Round structure and replace its Pool-wide closing check. Our proposal addresses both the feature and this coupling between responsibilities.

The relevant implementation boundaries are [PoolService](../backend/pools/service.py) and [PickService](../backend/picks/service.py).

##### Coupling and cohesion analysis

**Integration strength.** The current interaction combines model coupling, because PickService understands Pool, Bet and Outcome structures, and functional coupling, because it applies pool-related business rules. The validation operation moves this interaction towards contract coupling: PickService needs to understand the request and its success or rejection, while PoolService owns the rules behind that response. This reduces shared knowledge.

**Distance.** The modules already belong to the same application and deployment, so their structural distance remains low. Keeping Round and Bet authoring together also keeps their necessary joint changes local. An independently deployed Round service would increase distance while retaining dependencies on Pool ownership and Bet availability.

**Volatility.** Competition structure and participation rules belong to our core prediction domain, where further evolution is expected. US29 provides a concrete example of changing deadline rules. The refactoring does not make these business rules less volatile. A later change to deadline ownership could stay within pool management while the validation contract remains stable. Changes to that contract would still affect PickService.

Cohesion improves because PoolService owns competition availability rules and PickService owns participant answers. This follows Khononov's balance because strong relationships remain local within pool management, while less knowledge crosses into the Picks module.

##### Alternatives, decision, and consequences

The options are to keep validation in PickService and teach it the Round structure,
move availability validation behind PoolService, or introduce a separate Round
service. The first option is smaller initially but increases PickService's
knowledge of competition structure. A separate service adds coordination and,
if independently deployed, network and deployment costs without an independent
business boundary.

The proposed decision is to keep Round authoring within pool management and
introduce an explicit validation operation on PoolService when implementing
multiple Rounds in a subsequent sprint.

Round will belong to pool management, with Pool remaining the authoring aggregate
root established by [ADR 0004](adr/0004-pools-contain-bets.md). Pool remains responsible for the organizer's authority and the arrangement of its Rounds, each Round determines when its Bets accept Picks. Existing Pools can be treated as having one Round, and adding another must preserve earlier answers and results. Round uses the same language and ownership rules as Pool and Bet, so this change does not justify a new bounded context.

PickService will ask PoolService whether a Pick is allowed through an explicit
operation, such as `validate_pick_target()`. PoolService will check the Bet's
relationship to the Pool, the Round's deadline, whether the Bet is unresolved
and whether the Outcome is valid. PickService will retain responsibility for
recording or replacing the participant's answer. Reading saved Picks should
also use an interface that hides how Bets are grouped into Rounds.

This keeps changes to competition structure and deadlines together while letting
PickService focus on saving answers. The cost is a new service contract, migration
of existing Pools to a single Round, and updates to authoring, reads and tests.
The contract must define rejection behavior and avoid exposing Round internals.

## Iteration 2

### 1. Project overview

The product vision and principal stakeholders remain unchanged. This iteration
updates the architecture representation to show the existing authentication
integration and analyzes the introduction of open-ended Bets. See the [Iteration 2 vision](iterations/2/i02.d001-vision.md)
and [MVP](iterations/2/i02.d002-mvp.md) for the iteration's product context.

### 2. Domain discovery and modeling

#### 2.1. Domain model

![Iteration 2 domain model, unchanged from Iteration 1](diagrams/1/DomainModel.png)

[PlantUML source reused from Iteration 1](diagrams/1/DomainModel.puml)

The vision has not shifted, so Iteration 2 reuses the same domain diagram.
Its concepts, associations and broader scope remain as explained in Iteration 1.
Authentication integration changes the component view, not this conceptual model.

### 3. High-level architecture

![Iteration 2 component diagram](diagrams/2/components.svg)

[PlantUML source](diagrams/2/components.puml) · [PNG export](diagrams/2/components.png)

This iteration separates **Supabase Auth** from **Supabase Data API + PostgreSQL**
and adds the previously omitted authentication dependencies. The SvelteKit
**server** calls Auth for sign-up, sign-in, session renewal and sign-out. Browser
scripts do not call Supabase directly. The server manages httpOnly session cookies
and forwards the access token to Flask for authenticated application requests.
See [the session hook](../frontend/src/hooks.server.ts) and
[the API client](../frontend/src/lib/server/api.ts).

Both SvelteKit and Flask verify token signatures using Supabase's public signing
keys. Flask fetches and caches those keys, then validates tokens locally rather
than calling Auth for every request, as established by
[ADR 0001](adr/0001-verify-supabase-tokens-locally.md) and implemented in
[the token verifier](../backend/shared/auth.py).

Application-table access still goes through Flask under
[ADR 0003](adr/0003-flask-is-the-only-door-to-app-tables.md). The frontend's Auth
integration does not grant it direct access to application data. Within Flask,
users, pools and picks retain their module boundaries. The scores module derives Records
and Leaderboards through PoolService and PickService. Notifications remain planned.
[The architecture document](architecture.md) details these internal interactions.

This is an update to the documentation of existing behavior, not a new
authentication implementation.

### 4. Future change scenarios: coupling, cohesion, and design decisions

#### 4.1. Scenario 2 — Supporting open-ended Bets alongside multiple-choice Bets

**First documented:** 2026-11-20.

##### Change scenario and design context

An organizer running a football prediction Pool may want to ask “Who will
score first?” without listing every possible player. [US28](iterations/2/i02.d003-user-stories.md#us28-create-and-answer-an-open-ended-bet--later)
describes this feature, and the [vision domain model](diagrams/1/DomainModel.puml)
already includes `OpenEndedBet`. This scenario uses the current shared Pool
deadline and can be implemented independently of the Rounds proposal.

Today, each Bet has two to ten predefined Outcomes. Radio buttons and dropdowns
are two presentations of the same choice format. `PoolService` validates the
option list when creating a Bet. `PickService` loads the Pool, finds the Bet,
checks whether it accepts Picks, and verifies that the submitted `outcome_id`
belongs to it. The repository stores the Outcome ID, and `ScoreService`
compares it with the winning Outcome when computing Records.
[PoolService](../backend/pools/service.py) · [PickService](../backend/picks/service.py) · [Pick repository](../backend/picks/repository.py) · [ScoreService](../backend/scores/service.py)

The first implementation will let organizers create a text Bet without an
option list and let participants submit, retrieve, and replace a text Pick.
Both formats follow the same rules for identity, deadline, and visibility.
Each User has at most one Pick per Bet. A blank, oversized, or otherwise
invalid answer leaves the previous Pick intact. Before the deadline, a User
can read only their own Picks. From the deadline onward, the existing reveal
rule applies to both formats.

##### Coupling and cohesion analysis

**Strength.** `PickService` is coupled to the Pool and Bet models because it
traverses `pool.bets` and reads Bet options and resolution state. It also relies
on their behavior to decide whether a Pick can be saved. A second dependency
is the assumption that every answer is an Outcome ID. That assumption connects
authoring, submission, persistence, API serialization, frontend rendering, and
scoring. Representing `ChoiceAnswer` and `TextAnswer` explicitly and placing
format-specific validation behind an `AnswerValidationStrategy` contract lets
the shared submission flow depend on a validation operation and its result.
Each strategy owns the rules for its answer format. `PickService` still depends
on Pool structure, and the strategies need the Bet's answer configuration.
The two modules also need to agree on the Bet's declared answer type.

**Distance.** `pools`, `picks`, and `scores` run in the same Flask application
and can be changed together. Keeping answer validation inside `picks` limits
the number of modules involved when a format rule changes. The answer
representation also crosses the HTTP boundary. Flask serializers, OpenAPI,
SvelteKit types, form actions, and components must agree on the payload and
response fields. Keeping the existing choice payload reduces coordination for
current clients. Adding text still requires a database migration and changes
on both sides of the API.
[OpenAPI](iterations/2/i02.d007.openapi.yaml) · [Frontend types](../frontend/src/lib/types.ts) · [Bet form](../frontend/src/lib/components/BetForm.svelte) · [Bet card](../frontend/src/lib/components/BetCard.svelte)

**Volatility.** Volatility is the likelihood that a component will need to
change over time. We expect answer-format validation to have higher volatility
than the shared Pick submission flow. US28 leaves text limits open, so the text
validator is likely to change as the team agrees on accepted input. The vision
also includes numerical and list-selection Bets, making additional validators
plausible. Choice validation has lower expected volatility because the existing
rule that an Outcome must belong to its Bet is already defined and tested.

The one-Pick-per-User-and-Bet invariant and identity checks have lower expected
volatility because the planned formats use the same participation rules.
Deadline and visibility logic may change when Rounds are introduced, as analyzed
in Scenario 1. Resolution and scoring are likely to change when the team defines
how text answers are judged. API serializers, frontend forms and repository
mappings will change when a new answer format is introduced, while adjustments
to an existing format's validation should usually stay within its strategy,
tests and any matching UI hints. These are qualitative expectations based on
the backlog and unresolved requirements. The Strategy contract is intended to
keep the common submission flow stable as format-specific rules evolve, at the
cost of maintaining that contract and the selection of strategies.

**Cohesion.** The `pools` module defines which answer format a Bet accepts and
validates its configuration. The `picks` module validates and stores a User's
answer and owns the common submission and visibility rules. The `scores`
module calculates Records and ranks. Keeping one submission flow gives
both formats the same identity, deadline, and replacement behavior.

##### Alternatives, decision, and consequences

1. **Use two optional fields directly on the domain Pick.** This is the
   smallest model change. Every consumer must interpret which field is
   present, and the model needs an invariant to reject Picks with both
   fields populated or both empty.
2. **Use one typed answer on the domain Pick and one submission flow.**
   A Pick contains either `ChoiceAnswer` or `TextAnswer`. This makes the
   valid shapes explicit and adds mapping code at the API and persistence
   boundaries. Format validation can use functions selected inside PickService
   or Strategy implementations behind one interface. Functions have less setup
   for two formats. Strategy localizes changes as formats gain different rules,
   but adds an interface, implementations and a selection mechanism.
3. **Use separate submission services for choice and text.** Each service
   could evolve independently, but both need the same identity, deadline,
   replacement, and privacy rules. With two simple formats, the additional
   coordination outweighs that benefit.

**Decision for the next implementation sprint.** Choose option 2. Introduce
a Bet answer type (`choice` or `text`) independently of its presentation,
and give Pick one typed `answer`. Keep one `PickService` and apply the
**Strategy pattern** to answer validation within the `picks` module. Define
an `AnswerValidationStrategy` interface with an operation such as
`validate(payload, bet_configuration) -> Answer`, returning a validated
`ChoiceAnswer` or `TextAnswer` or raising the existing `ValidationError`.
`ChoiceAnswerValidator` checks that the supplied Outcome belongs to the Bet.
`TextAnswerValidator` trims text and checks the limit agreed by the team before
implementation. A mapping from Bet type to validator selects the strategy.
An unsupported type produces a validation error before any Pick is saved.

PickService keeps the common identity, availability and replacement checks,
invokes the selected strategy, and passes the validated answer to its
repository. PoolService continues to validate Bet configuration when authoring.
This choice follows the expected evolution toward further Bet types and gives
each format one place for its validation rules. The extra interface and
selection mapping add complexity for the initial two formats. A new format
requires a strategy and a mapping entry, together with API, storage and UI
support. A change to the shared validation contract can affect every strategy.

Keep the existing `outcome_id` field in choice requests and responses.
Add `answer_text` for text requests and responses. Reject requests that
supply both fields, supply neither, or use the wrong field for the Bet type.
In PostgreSQL, keep both formats in the existing Picks table, enforce that
exactly one answer column is populated, and retain the foreign key for
choice Outcomes and the uniqueness of `(bet_id, user_id)`. Mark existing
Bets as `choice` and preserve their Picks and winning Outcomes. The
repository maps the two storage columns to the typed domain answer.
[Pick repository](../backend/picks/repository.py) · [Schema migration](../backend/migrations/20261104210948_pool_contains_bets.sql)

The first release will support creation, submission, editing, and reveal
for text Bets. While the team defines how to judge equivalent text answers,
the Resolve endpoint will reject text Bets and their Picks will contribute
zero wins and zero losses. A User with only a text Pick can still appear
with a `0/0` Record, as a User with only an unresolved choice Pick can today.
The cost of this staged delivery is that organizers can collect and reveal
text answers before they can score them.

The sprint acceptance checks will cover creation without options, saving
and reloading a text Pick, preserving the previous answer after an invalid
replacement, and revealing both answer formats at the same deadline.
Each strategy will have focused tests for valid and invalid answers. Submission
tests will check selection by Bet type and that a validation error preserves
the saved Pick.
An existing choice Bet and its saved Picks must still work through the
same API after migration.

## Iteration 3

### 5. Design patterns

#### 5.1. Strategy — validating a Pick's answer by the Bet's answer type

**Story:** [US28 Create and answer an open-ended Bet](https://github.com/MESW-LES-2627/les-project-group-8/issues/179).
**Follows:** the decision in [Scenario 2](#41-scenario-2--supporting-open-ended-bets-alongside-multiple-choice-bets).

##### Problem in context

Before US28, every answer was the id of one of the Bet's Outcomes.
`PickService.save_pick` ran the rules every Pick shares and then checked the
`outcome_id` inline, as its last step before writing
([`save_pick` before US28, lines 55–61](https://github.com/MESW-LES-2627/les-project-group-8/blob/5457dfb58ed400ece87c899bdf5ea5475524d15e/backend/picks/service.py#L55-L61)).
The shared rules are: the participant is the logged-in User, the Bet belongs to
the Pool, the Pool is open, and the Bet is unresolved.

US28 adds text Bets, whose answers follow different rules. A text answer is
trimmed, must be 1–500 Unicode code points, is kept as plain text, and must not
come with an `outcome_id`. Everything else stays the same for both formats:
identity (AC 28.10), the deadline (AC 28.7), replacing only your own Pick
(AC 28.6) and privacy until the deadline (AC 28.8). An invalid answer must leave
the saved one unchanged (AC 28.5).

The design problem is where the format-specific rules should live. The
submission flow carries the identity, deadline and replacement rules already
tested by US10, US15 and US16. It should not be edited each time a format is
added or a format's rule changes. Scenario 2 expects both kinds of change: the
text limit was open until refinement, and the vision lists numeric and list
Bets. The validated answer must also exist before the repository is called,
so that a rejected answer can never overwrite a saved one.

##### The pattern

We applied **Strategy** ([Refactoring.Guru](https://refactoring.guru/design-patterns/strategy);
Gamma et al., *Design Patterns*, 1994). What varies is one algorithm, "turn this
request body into a valid answer for this Bet", and which one applies depends
on the Bet. So the Bet holds it: each Bet is built with the strategy for its
answer type, and answers `parse_answer(payload)` by delegating to it.
`Pool.answer` runs the shared checks and asks the Bet for the answer;
`PickService` passes the typed result to the repository. Neither knows the
formats' rules or that a strategy exists.

| Strategy role | Our element | Where |
| :- | :- | :- |
| Strategy | `AnswerStrategy`, an abstract base class (`abc.ABC`) with the abstract method `parse(payload, bet) -> Answer` and the `answer_type` it handles | [answers.py:51](../backend/pools/answers.py) |
| Concrete strategy | `ChoiceAnswerStrategy(AnswerStrategy)`: the `outcome_id` must be one of `bet.options`; `answer_text` is refused | [answers.py:61](../backend/pools/answers.py) |
| Concrete strategy | `TextAnswerStrategy(AnswerStrategy)`: trim, 1–500 code points; `outcome_id` is refused | [answers.py:76](../backend/pools/answers.py) |
| Context | `Bet`, holding one `answer_strategy`; `Bet.answer_type` is read from it | [models.py:92–109](../backend/pools/models.py) |
| Context → Strategy call | `Bet.parse_answer(payload)` calls `self.answer_strategy.parse(payload, self)` | [models.py:107–109](../backend/pools/models.py) |
| Client that configures the context | The pool repository's `_to_bet` builds each Bet with `answer_strategy_for(answer_type)`; the test fake does the same | [repository.py:138–150](../backend/pools/repository.py), [answers.py:103](../backend/pools/answers.py) |
| Caller | `Pool.answer` calls `bet.parse_answer(payload)` after the shared checks; `PickService.save_pick` saves the result with `create_or_replace` | [models.py:169–176](../backend/pools/models.py), [service.py:52–65](../backend/picks/service.py) |
| Strategy results | `ChoiceAnswer` and `TextAnswer`, stored as `Pick.answer` | [answers.py:35–48](../backend/pools/answers.py) |

```mermaid
classDiagram
    direction LR
    class Bet {
        <<Context>>
        +options: tuple~Outcome~
        +answer_strategy: AnswerStrategy
        +answer_type() AnswerType
        +parse_answer(payload) Answer
    }
    class AnswerStrategy {
        <<abstract>>
        +answer_type: AnswerType
        +parse(payload, bet) Answer
    }
    class ChoiceAnswerStrategy {
        +parse(payload, bet) ChoiceAnswer
    }
    class TextAnswerStrategy {
        +parse(payload, bet) TextAnswer
    }
    class ChoiceAnswer {
        +outcome_id: str
    }
    class TextAnswer {
        +text: str
    }
    class SupabasePoolRepository {
        +get_pool(pool_id) Pool
    }
    class Pool {
        +bets: tuple~Bet~
        +answer(bet_id, payload) Answer
    }
    class PickService {
        +save_pick(pool_id, bet_id, payload, user) Pick
    }
    Bet o--> "1" AnswerStrategy : answer_strategy
    AnswerStrategy <|.. ChoiceAnswerStrategy
    AnswerStrategy <|.. TextAnswerStrategy
    ChoiceAnswerStrategy ..> ChoiceAnswer : returns
    TextAnswerStrategy ..> TextAnswer : returns
    SupabasePoolRepository ..> Bet : builds with answer_strategy_for(answer_type)
    PickService ..> Pool : answer(bet_id, payload)
    Pool ..> Bet : parse_answer(payload)
```

*Figure: the Strategy pattern as it appears in the `pools` module.*
[PlantUML source](diagrams/3/answer-strategy.puml)

Two choices follow from Python, which has no `interface` keyword. The
Strategy is an abstract base class: `AnswerStrategy` subclasses `abc.ABC` and
marks `parse` with `@abstractmethod`. Each concrete strategy declares that it
implements the interface by subclassing it, which is the realization arrow in
the figure. Python refuses to instantiate the interface itself, or any
subclass that leaves `parse` unimplemented, with a `TypeError`. The concrete
strategies inherit no behavior, only the contract, and the Bet uses its
strategy through composition: it holds one, given when the Bet is built,
instead of being subclassed per answer type.

The strategies keep no state, so every Bet of a type shares one instance
(`CHOICE_ANSWER`, `TEXT_ANSWER`). A Bet's answer type is read from its
strategy, so the two cannot disagree. A check that runs when `answers.py` is
imported stops the app at startup if an `AnswerType` has no strategy.

The first version, shipped with US28, kept the strategies in `picks`:
`PickService` held a mapping from answer type to strategy and chose one on
every request
([`picks/answers.py` at `28e3f6d`](https://github.com/MESW-LES-2627/les-project-group-8/blob/28e3f6d4a8e7e90f1f344dcf206fdb660fd84d16/backend/picks/answers.py)).
That made `PickService` the Context and left the Bet as plain data;
[§6.2](#62-data-class--pool-bet-and-leaderboardentry) explains why the strategy
moved into the Bet.

Evidence: [US28 acceptance tests](../backend/tests/acceptance/test_us28_open_ended.py),
which go through both strategies via the HTTP API, following the team's
[testing approach](iterations/3/i03.d004-testing.md#testing-policy).

##### Consequences and alternatives

**What the pattern gave us.**

- *Changes stayed local.* Adding text answers replaced five lines at the end of
  `save_pick` with four; none of its shared checks changed, and the US10, US15
  and US16 tests passed after only the stored-answer assertions were updated.
  On the server, changing the text limit touches only `TextAnswerStrategy`
  and the AC 28.4/28.5 examples. The same 500 is repeated outside the pattern,
  in the SvelteKit action, the `BetCard` hint, the migration's check and the
  OpenAPI file.
- *AC 28.5 holds for any format.* A strategy either returns an answer or
  raises. `create_or_replace` only runs with a returned answer, so a rejected
  answer never reaches the database; the AC 28.5 tests check that the saved
  answer survives.
- *Callers ask the Bet.* No service maps answer types to strategies or knows
  that one exists; `save_pick` makes one call to the Pool, and `Pool.answer`
  one call to the Bet.
- *Typed results.* The repository ([`_answer_columns`](../backend/picks/repository.py))
  and `ScoreService` match on `ChoiceAnswer`/`TextAnswer` instead of checking
  which nullable field is set.

**What it cost.**

- *Indirection.* Neither `save_pick` nor `Pool.answer` shows what a valid
  choice answer is: a reader has to follow `Bet.parse_answer` into `answers.py`.
- *The answer types live in `pools`.* `ChoiceAnswer` and `TextAnswer` are what
  a Pick stores, but `picks` imports them from `pools`, because the Bet that
  builds them lives there.
- *Whoever builds a Bet must choose its strategy.* The repository and the test
  fake each call `answer_strategy_for`. A new place that builds Bets and
  forgets it gets the choice strategy, the field's default.
- *It only covers parsing.* Bet authoring (`parse_new_bet`), the repository's
  column mapping, JSON serialization, scoring and the Svelte components still
  branch on the answer type. A new format still touches about six places. We
  kept those as simple conditionals, because one polymorphic "answer format"
  class handling parsing, storage, serialization and scoring would tie
  `pools`, `picks` and `scores` to a single hierarchy.
- *Marginal with two formats.* A dict of two functions would behave the same.
  The class form pays off mainly by naming the contract and making each
  format's rules one place to read; it does not yet pay off in volume.

**Alternatives we considered.**

| | Strategy held by the Bet (chosen) | Strategy chosen by `PickService` (first version) | `if/elif` on `answer_type` in `save_pick` | `Bet` subclasses (`ChoiceBet`, `TextBet`) |
| :- | :- | :- | :- | :- |
| Adding a format | New class and `_STRATEGIES` entry; no caller changes | New class and mapping entry; `save_pick` unchanged | Edit `save_pick`, next to the identity and deadline rules | New subclass; every place that builds Bets picks the class |
| Changing the server's text limit | `TextAnswerStrategy` only | The text strategy only | Inside `save_pick` | Inside `TextBet` |
| Who knows which rule applies | The Bet | `PickService` | `PickService` | The Bet's class |
| Answer types live in | `pools` | `picks` | `picks` | `pools` |
| Size today | 1 abstract class, 2 classes, 1 lookup | The same, plus a mapping injected into `PickService` | About 15 lines added to `save_pick` | A Bet hierarchy |

The first version is the one we shipped with US28. It kept `save_pick` free of
format rules, but `PickService` had to know that Bets come with strategies and
pick the right one on every request, while the Bet stayed plain data. Holding
the strategy in the Bet keeps the same classes and moves only the choice, to
the place that builds the Bet.

The `if/elif` version is simpler to read and would have been enough for US28
alone. We rejected it because every future format or rule change would edit
the method that enforces identity and the deadline, which are the rules with
the most acceptance tests behind them, and because the field-exclusion rules
for each format would sit side by side in one method.

`Bet` subclasses would also put the rule in the Bet. We kept composition
because the answer format is one behavior among the Bet's: subclassing for it
turns one frozen dataclass into a hierarchy, and a second behavior that varies
independently would multiply the subclasses. A strategy is one field. Separate
submission services per format were ruled out in Scenario 2: they would
duplicate the shared rules.

### 6. Code smells and refactorings

Smell and refactoring names follow the
[Refactoring.Guru catalog](https://refactoring.guru/refactoring/catalog).
Evidence for §§6.1–6.3 points to commit
[`28e3f6d`](https://github.com/MESW-LES-2627/les-project-group-8/tree/28e3f6d4a8e7e90f1f344dcf206fdb660fd84d16)
on `staging`. Evidence for §§6.4–6.5 points to commit
[`ce99813`](https://github.com/MESW-LES-2627/les-project-group-8/tree/ce99813b30439c65a648cb67e2ef868829033d72).
These links keep showing the code as reviewed after it changes.

| | Smell | Where | Refactoring | Status |
| :- | :- | :- | :- | :- |
| 6.1 | Comments | `PickService.list_all_picks` | Rename Method | Implemented |
| 6.2 | Data Class | `Pool`, `Bet`, `LeaderboardEntry` | Extract Method, Move Method | Implemented |
| 6.3 | Duplicate Code | `_utc_iso`, `_is_uuid` | Extract Method | Partially implemented |
| 6.4 | Long Method | Pool page `load()` | Extract Method | Implemented |
| 6.5 | Feature Envy | `scores._is_correct()` | Move Method | Not implemented |

#### 6.1. Comments — the deadline rule on `list_all_picks`

##### Location and evidence

[`PickService.list_all_picks`](https://github.com/MESW-LES-2627/les-project-group-8/blob/28e3f6d4a8e7e90f1f344dcf206fdb660fd84d16/backend/picks/service.py#L41-L55)
is public and returns every User's Picks in a Pool, whatever the deadline.
Its first line is a comment
([line 42](https://github.com/MESW-LES-2627/les-project-group-8/blob/28e3f6d4a8e7e90f1f344dcf206fdb660fd84d16/backend/picks/service.py#L42)):
it ignores the deadline, so no route may return it while the Pool is open
(US16). Nothing in the method checks this. Three endpoints reach it, and each
caller checks the deadline itself first:

| Endpoint | Caller that checks | Then calls |
| :- | :- | :- |
| `GET /pools/{id}/picks` | [`PickService.list_picks`](https://github.com/MESW-LES-2627/les-project-group-8/blob/28e3f6d4a8e7e90f1f344dcf206fdb660fd84d16/backend/picks/service.py#L32-L39) (`picks_are_public`) | `list_all_picks` |
| `GET /pools/{id}/leaderboard` | [`ScoreService.get_leaderboard`](https://github.com/MESW-LES-2627/les-project-group-8/blob/28e3f6d4a8e7e90f1f344dcf206fdb660fd84d16/backend/scores/service.py#L21-L22) (`picks_are_public`) | `_records_in` → `list_all_picks` |
| `GET /users/{id}/record` | [`ScoreService._selected_pools`](https://github.com/MESW-LES-2627/les-project-group-8/blob/28e3f6d4a8e7e90f1f344dcf206fdb660fd84d16/backend/scores/service.py#L58-L62) (409 if a Pool is open) | `_records_in` → `list_all_picks` |

This is the [Comments](https://refactoring.guru/smells/comments) smell: the
comment states a rule the code needs but does not enforce.

##### Design consequences

Three callers each check the deadline themselves before calling it, and the
method trusts them. The only thing telling a fourth caller to do the same is the
comment at `picks/service.py:42`. The rule it protects is US16, that nobody sees
another User's Picks before the deadline, which is the most sensitive rule in
the app. A new endpoint that lists Picks, such as an export, would leak them if
its author missed the comment, and no existing test would fail: the US16 tests
only go through the three endpoints above. The method is public on purpose,
because `scores` needs every Pick to count wins and losses, so making it private
is not an option.

##### Possible refactoring

[Rename Method](https://refactoring.guru/rename-method), for example to
`picks_after_deadline`, so the name carries the rule at every call site instead
of a comment that only someone reading the method sees.

The Data Class refactoring in [§6.2](#62-data-class--pool-bet-and-leaderboardentry)
then moves the rule into the Pool, with the other State checks. A method such
as `Pool.reveal(picks)` returns the Picks once the deadline has passed and
raises before it, so the Pool enforces the rule instead of trusting each caller,
and the comment goes. The callers stop reading `pool.state()` and only decide
what an open Pool means for them, by handling that error: own Picks, an empty
list or 409.

##### Implementation status

Implemented. The method is now `picks_after_deadline`, and it returns
`pool.reveal(...)`, so the Pool raises `PicksNotRevealed` before the deadline
and the comment is gone. The callers catch that error instead of reading
`picks_are_public`, which the Pool's States no longer have.

#### 6.2. Data Class — `Pool`, `Bet` and `LeaderboardEntry`

##### Location and evidence

[`Bet`](https://github.com/MESW-LES-2627/les-project-group-8/blob/28e3f6d4a8e7e90f1f344dcf206fdb660fd84d16/backend/pools/models.py#L88-L101)
and [`Pool`](https://github.com/MESW-LES-2627/les-project-group-8/blob/28e3f6d4a8e7e90f1f344dcf206fdb660fd84d16/backend/pools/models.py#L104-L123)
are [Data Classes](https://refactoring.guru/smells/data-class): fields, a state
lookup and `find_bet`. The [architecture](architecture.md#modules) describes
models as "plain dataclasses" on purpose. Every decision about them is made by
services that read their fields, which is Feature Envy on the other side:

- [`PoolService.create_bet`](https://github.com/MESW-LES-2627/les-project-group-8/blob/28e3f6d4a8e7e90f1f344dcf206fdb660fd84d16/backend/pools/service.py#L46-L55)
  compares `pool.creator.id` and calls `pool.state().require_bet_creation()`.
- [`PoolService.require_resolvable_bet`](https://github.com/MESW-LES-2627/les-project-group-8/blob/28e3f6d4a8e7e90f1f344dcf206fdb660fd84d16/backend/pools/service.py#L57-L67)
  calls `pool.find_bet`, compares `pool.decider.id` and calls two state guards.
- [`PickService.save_pick`](https://github.com/MESW-LES-2627/les-project-group-8/blob/28e3f6d4a8e7e90f1f344dcf206fdb660fd84d16/backend/picks/service.py#L63-L88)
  calls `pool.find_bet`, two state guards and the strategy for `bet.answer_type`.
- [`ScoreService.get_leaderboard`](https://github.com/MESW-LES-2627/les-project-group-8/blob/28e3f6d4a8e7e90f1f344dcf206fdb660fd84d16/backend/scores/service.py#L19-L33)
  ranks [`LeaderboardEntry`](https://github.com/MESW-LES-2627/les-project-group-8/blob/28e3f6d4a8e7e90f1f344dcf206fdb660fd84d16/backend/scores/models.py#L6-L12)
  objects whose `rank` starts at 0 and is set from outside, after sorting.

##### Design consequences

A Pool's rules exist only as sequences of calls in services. "Only the decider
resolves, only after the deadline, only once" is checked by
`require_resolvable_bet`, but `publish_resolution` is a separate public method
on the same service. `ResolutionService` must remember to call the first before
the second, and nothing in `Pool` or `Bet` stops a new use case from skipping
it. To learn what a Pool allows, a reader has to read four services.

The patterns leak as well. Eight call sites in three services know that a Pool
or a Bet has a State object (`pool.state().require_pick()` and similar), and `PickService`
knows that a Bet has a Strategy. A caller should only have to ask the Pool to
do something.

##### Possible refactoring

1. [Extract Method](https://refactoring.guru/extract-method) on each guard block
   in the services, then [Move Method](https://refactoring.guru/move-method)
   onto the aggregate: `Pool.add_bet(new_bet, by)`, `Pool.answer(bet_id, raw)`
   and `Pool.resolve(bet_id, raw, by, pick_ids)`, plus `Pool.reveal(picks)`,
   which takes over the deadline check of
   [§6.1](#61-comments--the-deadline-rule-on-list_all_picks). Each checks the
   State itself and delegates to the Bet. The Bet holds the answer strategy of
   [§5.1](#51-strategy--validating-a-picks-answer-by-the-bets-answer-type),
   chosen once when the repository builds it, instead of `PickService`
   choosing it on every call. The objects stay immutable: the methods return
   what the repository saves.
2. Move Method for the counting and ranking in `ScoreService` into the scores
   models, so a Leaderboard is built already ranked.

Expected result: services load, call one domain method and save; no caller
mentions a State or a Strategy. Risks: when a request breaks several rules,
the order of the checks decides between 400, 403 and 409, so it must not
change. Resolving a text Bet needs that Bet's Pick ids from `picks`, so the
service fetches them before calling `Pool.resolve`; checking that the response
was not truncated stays in `PickService`. For the Bet to build answers,
`ChoiceAnswer` and `TextAnswer` move from `picks` to `pools`, which avoids a
`pools` ↔ `picks` cycle but changes the module argument in §5.1. The acceptance
tests for US10–US20, US29 and US33 pin the order through the HTTP API; only
`tests/fakes.py` builds Bets differently.

##### Implementation status

Implemented, as a series of pull requests. The Bet holds its answer
strategy ([§5.1](#51-strategy--validating-a-picks-answer-by-the-bets-answer-type)),
`Pool.add_bet`, `Pool.answer` and `Pool.resolve` check the Pool's rules, so
no service calls a State guard, and `Pool.reveal` guards every User's Picks
([§6.1](#61-comments--the-deadline-rule-on-list_all_picks)). The scores models
count a Pool's Scores and build its Leaderboard already ranked, so a
`LeaderboardEntry` gets its rank when it is created.

#### 6.3. Duplicate Code — `_utc_iso` and `_is_uuid`

##### Location and evidence

Two helpers exist twice, byte for byte ([Duplicate Code](https://refactoring.guru/smells/duplicate-code)):

- `_utc_iso`, which writes every timestamp in the API, in
  [`pools/presentation.py`](https://github.com/MESW-LES-2627/les-project-group-8/blob/28e3f6d4a8e7e90f1f344dcf206fdb660fd84d16/backend/pools/presentation.py#L50-L51)
  and [`picks/routes.py`](https://github.com/MESW-LES-2627/les-project-group-8/blob/28e3f6d4a8e7e90f1f344dcf206fdb660fd84d16/backend/picks/routes.py#L48-L49).
- `_is_uuid`, which turns a malformed id into a 404, in
  [`pools/service.py`](https://github.com/MESW-LES-2627/les-project-group-8/blob/28e3f6d4a8e7e90f1f344dcf206fdb660fd84d16/backend/pools/service.py#L162-L167)
  and [`users/service.py`](https://github.com/MESW-LES-2627/les-project-group-8/blob/28e3f6d4a8e7e90f1f344dcf206fdb660fd84d16/backend/users/service.py#L38-L43).

##### Design consequences

The timestamp format is part of the API: every timestamp is UTC and ends in `Z`.
The tests pin it for Pools only
([`test_us2_create_pool.py`](https://github.com/MESW-LES-2627/les-project-group-8/blob/28e3f6d4a8e7e90f1f344dcf206fdb660fd84d16/backend/tests/acceptance/test_us2_create_pool.py#L181));
the Pick test accepts either form
([`test_us10_pick.py`](https://github.com/MESW-LES-2627/les-project-group-8/blob/28e3f6d4a8e7e90f1f344dcf206fdb660fd84d16/backend/tests/acceptance/test_us10_pick.py#L58)).
If one copy changed, Pools and Picks would disagree and no test would fail.

Without `_is_uuid`, PostgREST rejects a malformed id and the generic handler
answers 500 instead of 404. Every new lookup by id has to remember to copy it.

Both functions are short and have not changed so far, so this is the least
costly smell here. It is listed because the format is a contract the frontend
relies on, and its owner today is whichever copy changes first.

##### Possible refactoring

[Extract Method](https://refactoring.guru/extract-method) into `shared/`:
`is_uuid` next to the other input checks in `shared/validation.py`, and
`utc_iso` in a new `shared/json.py`. Both modules import them. `shared/` still
depends on no module, as [rule 3](architecture.md#dependency-rules) requires.
The risk is close to none. The strings must stay the same, which the US2
deadline assertion and the malformed-id cases in the US18 tests check.

##### Implementation status

Partially implemented. Pools and Users now share
[`is_uuid()`](https://github.com/MESW-LES-2627/les-project-group-8/blob/ce99813b30439c65a648cb67e2ef868829033d72/backend/shared/validation.py#L8-L13).
[`pools/serializers.py`](https://github.com/MESW-LES-2627/les-project-group-8/blob/ce99813b30439c65a648cb67e2ef868829033d72/backend/pools/serializers.py#L102-L103)
and [`picks/routes.py`](https://github.com/MESW-LES-2627/les-project-group-8/blob/ce99813b30439c65a648cb67e2ef868829033d72/backend/picks/routes.py#L72-L73)
still have separate `_utc_iso()` helpers.

#### 6.4. Long Method — loading the Pool page

##### Location and evidence

The Pool page's [`load()`](https://github.com/MESW-LES-2627/les-project-group-8/blob/ce99813b30439c65a648cb67e2ef868829033d72/frontend/src/routes/pools/%5Bid%5D/+page.server.ts#L118-L202)
is 85 lines long. It handles Pool errors and previews, coordinates three
additional requests, and builds the page data. The Pool fetch already has a
helper, [`readPool()`](https://github.com/MESW-LES-2627/les-project-group-8/blob/ce99813b30439c65a648cb67e2ef868829033d72/frontend/src/routes/pools/%5Bid%5D/+page.server.ts#L105-L116).
The remaining mix of request handling and response construction makes this a
[Long Method](https://refactoring.guru/smells/long-method).

##### Design consequences

The shape of the page data is assembled separately for a
[failed Pool request](https://github.com/MESW-LES-2627/les-project-group-8/blob/ce99813b30439c65a648cb67e2ef868829033d72/frontend/src/routes/pools/%5Bid%5D/+page.server.ts#L132-L141),
a [preview](https://github.com/MESW-LES-2627/les-project-group-8/blob/ce99813b30439c65a648cb67e2ef868829033d72/frontend/src/routes/pools/%5Bid%5D/+page.server.ts#L146-L155),
and a [full Pool](https://github.com/MESW-LES-2627/les-project-group-8/blob/ce99813b30439c65a648cb67e2ef868829033d72/frontend/src/routes/pools/%5Bid%5D/+page.server.ts#L192-L200).
Adding a field that the page always expects takes three edits, and missing
one branch can produce inconsistent page data. The two places that handle a
`401`, [the Pool fetch](https://github.com/MESW-LES-2627/les-project-group-8/blob/ce99813b30439c65a648cb67e2ef868829033d72/frontend/src/routes/pools/%5Bid%5D/+page.server.ts#L110-L112)
and [the Picks fetch](https://github.com/MESW-LES-2627/les-project-group-8/blob/ce99813b30439c65a648cb67e2ef868829033d72/frontend/src/routes/pools/%5Bid%5D/+page.server.ts#L183-L185),
both clear cookies and reset `locals.session`. A change to session cleanup
needs to reach both paths.

##### Possible refactoring

Use [Extract Method](https://refactoring.guru/extract-method) to move the Picks
request and its error handling to `loadPicks()`. Extract the session cleanup
shared with `readPool()` and the default page data shared by the failure and
preview branches. Keep the pending Join request count and the order in which
requests start in `load()`. Preserve the anonymous retry in `readPool()` after
a `401` and the Picks fetch's handling of `403`. The
[US37 preview test](https://github.com/MESW-LES-2627/les-project-group-8/blob/ce99813b30439c65a648cb67e2ef868829033d72/frontend/e2e/visibility.spec.ts#L47)
covers what the visitor sees. A focused loader test could verify that the
preview starts none of the three requests and that a `401` on either fetch
clears the session.

##### Implementation status

Implemented. The [Pool page loader](../frontend/src/routes/pools/%5Bid%5D/+page.server.ts)
delegates Pick loading to `loadPicks()`, uses `clearLocalSession()` for both
`401` paths, and builds the failure and preview responses through
`emptyPoolPage()`. The [loader tests](../frontend/src/routes/pools/%5Bid%5D/page.server.test.ts)
cover the anonymous retry, the preview without follow-up requests, and the
handling of Picks errors on the full page.

#### 6.5. Feature Envy — scoring knows how a Resolution determines correctness

##### Location and evidence

[`scores._is_correct()`](https://github.com/MESW-LES-2627/les-project-group-8/blob/ce99813b30439c65a648cb67e2ef868829033d72/backend/scores/models.py#L39-L44)
inspects the Resolution type and compares a choice answer with the winning
Outcome. For free-text Picks, it reads `pick.is_correct`, which
[`PickService._all_picks()`](https://github.com/MESW-LES-2627/les-project-group-8/blob/ce99813b30439c65a648cb67e2ef868829033d72/backend/picks/service.py#L71-L84)
fills from `TextResolution.judgements`. This is
[Feature Envy](https://refactoring.guru/smells/feature-envy) because the
scoring function depends on the Resolution types and on the Pick service's
interpretation of a free-text Resolution. It is the scoring case of the
branching outside the Bet described in
[§5.1](#51-strategy--validating-a-picks-answer-by-the-bets-answer-type).

##### Design consequences

Changing how a Resolution represents correctness requires checking both
modules. For example, if the Pick service stops populating `is_correct` when it
loads a free-text Pick, that Pick can stop contributing to the Record even
though its Resolution still contains a judgement. The counting code treats a
missing judgement as neither a win nor a loss, so the resulting totals can
look valid.

##### Possible refactoring

Use [Move Method](https://refactoring.guru/move-method) to put the correctness
rules in the existing
[`AnswerStrategy`](https://github.com/MESW-LES-2627/les-project-group-8/blob/ce99813b30439c65a648cb67e2ef868829033d72/backend/pools/answers.py#L71-L110),
which already parses answers and Resolutions. `Bet` can expose the operation
and delegate with the Pick ID, answer and Resolution. The strategy keeps the
rules that vary by answer type together. Scoring and Pick annotation use the
same rule, while storage and serialization retain their existing roles.
Preserve the Pick response and the Reveal check,
and keep `False` distinct from `None`. The
[US33 tests](https://github.com/MESW-LES-2627/les-project-group-8/blob/ce99813b30439c65a648cb67e2ef868829033d72/backend/tests/acceptance/test_us33_resolve_open_ended.py#L45)
check published judgements and Record totals. The
[US31 tests](https://github.com/MESW-LES-2627/les-project-group-8/blob/ce99813b30439c65a648cb67e2ef868829033d72/backend/tests/acceptance/test_us31_leaderboard.py#L26)
cover ordering, ties and the empty Leaderboard before the deadline.

##### Implementation status

Not implemented.
