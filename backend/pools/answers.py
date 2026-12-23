"""The rules of each answer type: one strategy per type (Strategy pattern).

A strategy checks the Outcomes and presentation of a Bet of its type, a Pick's
answer and the Resolution. Every Bet holds the strategy for its answer type, given
to it by whoever builds the Bet (the repositories, through `answer_strategy_for`).
Callers ask the Bet for a Pick's answer with `Bet.parse_answer`, or for its
Resolution with `Bet.resolve`, and never see the strategy. A new answer type adds a
strategy here and an entry in `_STRATEGIES`; storage and JSON still map each type.

Whether a Pick is correct is not a rule of the strategy. The Resolution judges it
from its own data, and callers ask with `Bet.pick_correctness`.
"""

from __future__ import annotations

from abc import ABC, abstractmethod
from collections.abc import Callable, Mapping
from dataclasses import dataclass
from enum import Enum
from types import MappingProxyType
from typing import TYPE_CHECKING

from shared.errors import ValidationError
from shared.validation import valid_text

if TYPE_CHECKING:
    from .models import Bet

MAX_TEXT_ANSWER_LENGTH = 500
MIN_OPTIONS = 2
MAX_OPTIONS = 10
MAX_OPTION_LENGTH = 100
OPTIONS_RULE = f"A bet must have between {MIN_OPTIONS} and {MAX_OPTIONS} unique, non-empty options."

_ANSWER_FIELDS = ("outcome_id", "answer_text")
_RESOLUTION_FIELDS = ("winning_outcome_id", "judgements")


@dataclass(frozen=True)
class AnswerInput:
    """A Pick's answer as a request sends it, checked only for type; None when left out."""

    outcome_id: str | None = None
    answer_text: str | None = None


@dataclass(frozen=True)
class ResolutionInput:
    """A Resolution as a request sends it, checked only for type; None when left out."""

    winning_outcome_id: str | None = None
    judgements: dict[str, bool] | None = None


class BetPresentation(str, Enum):
    """How a Bet renders its options."""

    RADIO = "radio"
    DROPDOWN = "dropdown"


class AnswerType(str, Enum):
    """What kind of answer a Bet accepts, independently of how it is presented."""

    CHOICE = "choice"
    TEXT = "text"


@dataclass(frozen=True)
class ChoiceAnswer:
    """An answer to a multiple-choice Bet: one of its Outcomes."""

    outcome_id: str


@dataclass(frozen=True)
class TextAnswer:
    """An answer to an open-ended Bet: trimmed, non-empty free text."""

    text: str


Answer = ChoiceAnswer | TextAnswer


@dataclass(frozen=True)
class ChoiceResolution:
    """Resolution of a multiple-choice Bet: the winning Outcome."""

    winning_outcome_id: str

    def judge(self, pick_id: str, answer: Answer) -> bool:
        """Whether the Pick `pick_id` with `answer` chose the winning Outcome."""
        return answer == ChoiceAnswer(self.winning_outcome_id)


@dataclass(frozen=True)
class TextResolution:
    """Resolution of an open-ended Bet: correctness by Pick ID."""

    judgements: Mapping[str, bool]

    def __post_init__(self) -> None:
        object.__setattr__(self, "judgements", MappingProxyType(dict(self.judgements)))

    def judge(self, pick_id: str, answer: Answer) -> bool | None:
        """The Decider's judgement of the Pick `pick_id`; None if it was not judged."""
        return self.judgements.get(pick_id)


Resolution = ChoiceResolution | TextResolution


class AnswerStrategy(ABC):
    """The Strategy interface. Every answer type implements it by subclassing."""

    answer_type: AnswerType

    @abstractmethod
    def parse_shape(
        self, options: tuple[str, ...] | None, presentation: BetPresentation | None
    ) -> tuple[tuple[str, ...], BetPresentation]:
        """Return the Outcomes and presentation of a new Bet of this type, or raise ValidationError."""

    @abstractmethod
    def parse_shape_changes(
        self, options: tuple[str, ...] | None, presentation: BetPresentation | None
    ) -> tuple[tuple[str, ...] | None, BetPresentation | None]:
        """Return what an edit changes in the Outcomes and presentation of a Bet of this type; None keeps it."""

    @abstractmethod
    def parse_answer(self, fields: AnswerInput, bet: Bet) -> Answer:
        """Return the Pick's answer in `fields` for `bet`, or raise ValidationError."""

    @abstractmethod
    def parse_resolution(
        self, fields: ResolutionInput, bet: Bet, pick_ids: Callable[[], set[str]]
    ) -> Resolution:
        """Return the Resolution in `fields` for `bet`, or raise ValidationError.

        `pick_ids` returns the ids of the Picks to judge, for a type whose Resolution judges each Pick.
        """


class ChoiceAnswerStrategy(AnswerStrategy):
    """A choice answer, like a choice Resolution, is the id of one of the Bet's own Outcomes."""

    answer_type = AnswerType.CHOICE

    def parse_shape(
        self, options: tuple[str, ...] | None, presentation: BetPresentation | None
    ) -> tuple[tuple[str, ...], BetPresentation]:
        return _valid_options(options), presentation or BetPresentation.RADIO

    def parse_shape_changes(
        self, options: tuple[str, ...] | None, presentation: BetPresentation | None
    ) -> tuple[tuple[str, ...] | None, BetPresentation | None]:
        return (_valid_options(options) if options is not None else None), presentation

    def parse_answer(self, fields: AnswerInput, bet: Bet) -> ChoiceAnswer:
        _refuse_other_fields(fields, _ANSWER_FIELDS, "outcome_id", "a multiple-choice bet")
        outcome_id = fields.outcome_id
        if not isinstance(outcome_id, str) or outcome_id not in {
            option.id for option in bet.options
        }:
            raise ValidationError("Field 'outcome_id' must be one of the bet's options.")
        return ChoiceAnswer(outcome_id)

    def parse_resolution(
        self, fields: ResolutionInput, bet: Bet, pick_ids: Callable[[], set[str]]
    ) -> ChoiceResolution:
        _refuse_other_fields(fields, _RESOLUTION_FIELDS, "winning_outcome_id", "a multiple-choice bet")
        outcome_id = fields.winning_outcome_id
        if not isinstance(outcome_id, str) or not any(option.id == outcome_id for option in bet.options):
            raise ValidationError("Field 'winning_outcome_id' must be one of the bet's options.")
        return ChoiceResolution(outcome_id)


class TextAnswerStrategy(AnswerStrategy):
    """A text answer is plain text of 1 to 500 code points after trimming.

    The limit is fixed because the `picks_answer_text_check` constraint owns it too.
    Its Resolution judges every text Pick on the Bet as correct or not.
    """

    answer_type = AnswerType.TEXT

    def parse_shape(
        self, options: tuple[str, ...] | None, presentation: BetPresentation | None
    ) -> tuple[tuple[str, ...], BetPresentation]:
        _refuse_shape(options, presentation)
        return (), BetPresentation.RADIO

    def parse_shape_changes(
        self, options: tuple[str, ...] | None, presentation: BetPresentation | None
    ) -> tuple[tuple[str, ...] | None, BetPresentation | None]:
        _refuse_shape(options, presentation)
        return None, None

    def parse_answer(self, fields: AnswerInput, bet: Bet) -> TextAnswer:
        _refuse_other_fields(fields, _ANSWER_FIELDS, "answer_text", "a text bet")
        return TextAnswer(valid_text(fields.answer_text, "answer_text", MAX_TEXT_ANSWER_LENGTH))

    def parse_resolution(
        self, fields: ResolutionInput, bet: Bet, pick_ids: Callable[[], set[str]]
    ) -> TextResolution:
        _refuse_other_fields(fields, _RESOLUTION_FIELDS, "judgements", "a text bet")
        judgements = fields.judgements
        if judgements is None:
            raise ValidationError("Field 'judgements' must map Pick IDs to booleans.")
        # Called only now, once the fields are valid.
        if judgements.keys() != pick_ids():
            raise ValidationError("Classify every answer to this bet.")
        return TextResolution(judgements)


# The strategies hold no state, so every Bet of a type shares one instance.
CHOICE_ANSWER = ChoiceAnswerStrategy()
TEXT_ANSWER = TextAnswerStrategy()

_STRATEGIES: dict[AnswerType, AnswerStrategy] = {
    strategy.answer_type: strategy for strategy in (CHOICE_ANSWER, TEXT_ANSWER)
}

_missing = set(AnswerType) - set(_STRATEGIES)
if _missing:
    # Fail at startup rather than on the first Bet of that answer type.
    raise ValueError(f"No answer strategy for {sorted(t.value for t in _missing)}.")


def answer_strategy_for(answer_type: AnswerType) -> AnswerStrategy:
    return _STRATEGIES[answer_type]


def _refuse_other_fields(
    fields: AnswerInput | ResolutionInput, names: tuple[str, ...], expected: str, bet_kind: str
) -> None:
    for field in names:
        if field != expected and getattr(fields, field) is not None:
            raise ValidationError(f"Field '{field}' is not accepted for {bet_kind}.")


def _refuse_shape(options: tuple[str, ...] | None, presentation: BetPresentation | None) -> None:
    """A text Bet has neither Outcomes nor a presentation."""
    for field, value in (("options", options), ("presentation", presentation)):
        if value is not None:
            raise ValidationError(f"Field '{field}' is not accepted for a text bet.")


def _valid_options(raw: tuple[str, ...] | None) -> tuple[str, ...]:
    if raw is None or not MIN_OPTIONS <= len(raw) <= MAX_OPTIONS or not all(option.strip() for option in raw):
        raise ValidationError(OPTIONS_RULE)
    options = tuple(option.strip() for option in raw)
    if any(len(option) > MAX_OPTION_LENGTH for option in options):
        raise ValidationError(f"Each option must be at most {MAX_OPTION_LENGTH} characters.")
    if len({option.casefold() for option in options}) != len(options):
        raise ValidationError(OPTIONS_RULE)
    return options
