import pytest

from pools.answers import TextResolution


def test_text_resolution_owns_a_read_only_copy_of_its_judgements():
    original = {"correct": True, "incorrect": False}
    resolution = TextResolution(original)

    original["correct"] = False
    assert resolution.judgements == {"correct": True, "incorrect": False}
    with pytest.raises(TypeError):
        resolution.judgements["incorrect"] = True
