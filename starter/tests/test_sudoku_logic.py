import pytest

from sudoku_logic import (
    SIZE,
    create_empty_board,
    deep_copy,
    generate_puzzle,
    is_safe,
    is_unique_solution,
    is_valid_board_state,
)


def test_create_empty_board_has_expected_shape():
    board = create_empty_board()
    assert len(board) == SIZE
    assert all(len(row) == SIZE for row in board)
    assert all(cell == 0 for row in board for cell in row)


def test_is_safe_rejects_conflicts_in_row_and_column():
    board = create_empty_board()
    board[0][0] = 1
    board[0][1] = 2
    assert is_safe(board, 0, 2, 1) is False
    assert is_safe(board, 2, 0, 1) is False


def test_is_safe_allows_unique_value_in_empty_box():
    board = create_empty_board()
    board[0][0] = 1
    board[0][1] = 2
    board[0][2] = 3
    board[1][0] = 4
    board[1][1] = 5
    board[1][2] = 6
    board[2][0] = 7
    board[2][1] = 8
    assert is_safe(board, 2, 2, 9) is True


def test_generate_puzzle_returns_puzzle_and_solution():
    puzzle, solution = generate_puzzle(clues=40)
    assert isinstance(puzzle, list)
    assert isinstance(solution, list)
    assert len(puzzle) == SIZE
    assert len(solution) == SIZE
    assert puzzle != solution


def test_generate_puzzle_has_single_unique_solution():
    puzzle, _ = generate_puzzle(clues=40)
    assert is_unique_solution(puzzle) is True


def test_deep_copy_returns_independent_board():
    board = create_empty_board()
    copied = deep_copy(board)
    copied[0][0] = 5
    assert board[0][0] == 0
    assert copied[0][0] == 5


def test_is_valid_board_state_detects_conflicts():
    board = create_empty_board()
    board[0][0] = 1
    board[0][1] = 1
    assert is_valid_board_state(board) is False

    board = create_empty_board()
    board[0][0] = 1
    board[1][1] = 1
    assert is_valid_board_state(board) is False

    board = create_empty_board()
    board[0][0] = 1
    board[1][1] = 1
    board[2][2] = 1
    assert is_valid_board_state(board) is False
