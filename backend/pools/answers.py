"""How a Bet reads a submitted answer: one strategy per answer type (Strategy pattern).

Every Bet holds the strategy for its answer type, given to it by whoever builds the
Bet (the repositories, through `answer_strategy_for`). Callers ask the Bet for an
answer with `Bet.parse_answer` and never see the strategy. A new answer type adds a
strategy here and an entry in `_STRATEGIES`.
"""

from __future__ import annotations

from abc import ABC, abstractmethod
from dataclasses import dataclass
from enum import Enum
from typing import TYPE_CHECKING

from shared.errors import ValidationError
from shared.validation import required_text

if TYPE_CHECKING:
    from .models import Bet

MAX_TEXT_ANSWER_LENGTH = 500

_ANSWER_FIELDS = ("outcome_id", "answer_text")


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


class AnswerStrategy(ABC):
    """The Strategy interface. Every answer type implements it by subclassing."""

    answer_type: AnswerType

    @abstractmethod
    def parse(self, payload: dict, bet: Bet) -> Answer:
        """Return the answer in `payload` for `bet`, or raise ValidationError."""


class ChoiceAnswerStrategy(AnswerStrategy):
    """A choice answer is the id of one of the Bet's own Outcomes."""

    answer_type = AnswerType.CHOICE

    def parse(self, payload: dict, bet: Bet) -> ChoiceAnswer:
        _refuse_other_fields(payload, "outcome_id", "a multiple-choice bet")
        outcome_id = payload.get("outcome_id")
        if not isinstance(outcome_id, str) or outcome_id not in {
            option.id for option in bet.options
        }:
            raise ValidationError("Field 'outcome_id' must be one of the bet's options.")
        return ChoiceAnswer(outcome_id)


class TextAnswerStrategy(AnswerStrategy):
    """A text answer is plain text of 1 to 500 code points after trimming.

    The limit is fixed because the `picks_answer_text_check` constraint owns it too.
    """

    answer_type = AnswerType.TEXT

    def parse(self, payload: dict, bet: Bet) -> TextAnswer:
        _refuse_other_fields(payload, "answer_text", "a text bet")
        return TextAnswer(required_text(payload, "answer_text", MAX_TEXT_ANSWER_LENGTH))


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


def _refuse_other_fields(payload: dict, expected: str, bet_kind: str) -> None:
    for field in _ANSWER_FIELDS:
        if field != expected and field in payload:
            raise ValidationError(f"Field '{field}' is not accepted for {bet_kind}.")
