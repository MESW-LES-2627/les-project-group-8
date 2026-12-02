"""Answer validation strategies: one per Bet answer type (Strategy pattern).

`PickService` owns the rules every Pick shares (who answers, deadline, resolution,
one Pick per User and Bet). What a valid answer looks like depends on the Bet's
answer type, so that part is delegated to the strategy selected for `bet.answer_type`.
A new answer type adds a strategy here and an entry in `default_answer_validators`.
"""

from abc import ABC, abstractmethod
from typing import Mapping

from pools.models import AnswerType, Bet
from shared.errors import ValidationError
from shared.validation import required_text

from .models import Answer, ChoiceAnswer, TextAnswer

MAX_TEXT_ANSWER_LENGTH = 500

_ANSWER_FIELDS = ("outcome_id", "answer_text")


class AnswerValidationStrategy(ABC):
    """The Strategy interface. Every answer type implements it by subclassing."""

    @abstractmethod
    def validate(self, payload: dict, bet: Bet) -> Answer:
        """Return the validated answer in `payload` for `bet`, or raise ValidationError."""


class ChoiceAnswerValidator(AnswerValidationStrategy):
    """A choice answer is the id of one of the Bet's own Outcomes."""

    def validate(self, payload: dict, bet: Bet) -> ChoiceAnswer:
        _refuse_other_fields(payload, "outcome_id", "a multiple-choice bet")
        outcome_id = payload.get("outcome_id")
        if not isinstance(outcome_id, str) or outcome_id not in {
            option.id for option in bet.options
        }:
            raise ValidationError("Field 'outcome_id' must be one of the bet's options.")
        return ChoiceAnswer(outcome_id)


class TextAnswerValidator(AnswerValidationStrategy):
    """A text answer is plain text of 1 to 500 code points after trimming.

    The limit is fixed because the `picks_answer_text_check` constraint owns it too.
    """

    def validate(self, payload: dict, bet: Bet) -> TextAnswer:
        _refuse_other_fields(payload, "answer_text", "a text bet")
        return TextAnswer(required_text(payload, "answer_text", MAX_TEXT_ANSWER_LENGTH))


def default_answer_validators() -> Mapping[AnswerType, AnswerValidationStrategy]:
    return {
        AnswerType.CHOICE: ChoiceAnswerValidator(),
        AnswerType.TEXT: TextAnswerValidator(),
    }


def _refuse_other_fields(payload: dict, expected: str, bet_kind: str) -> None:
    for field in _ANSWER_FIELDS:
        if field != expected and field in payload:
            raise ValidationError(f"Field '{field}' is not accepted for {bet_kind}.")
