import copy
import random

SIZE = 9
EMPTY = 0

def deep_copy(board):
    return copy.deepcopy(board)

def create_empty_board():
    return [[EMPTY for _ in range(SIZE)] for _ in range(SIZE)]

def is_safe(board, row, col, num):
    if board[row][col] != EMPTY:
        return False

    row_values = set(board[row])
    if num in row_values:
        return False

    column_values = {board[r][col] for r in range(SIZE)}
    if num in column_values:
        return False

    start_row = (row // 3) * 3
    start_col = (col // 3) * 3
    box_values = {
        board[r][c]
        for r in range(start_row, start_row + 3)
        for c in range(start_col, start_col + 3)
    }
    if num in box_values:
        return False

    return True


def is_valid_board_state(board):
    row_seen = [set() for _ in range(SIZE)]
    col_seen = [set() for _ in range(SIZE)]
    box_seen = [set() for _ in range(SIZE)]

    for row in range(SIZE):
        for col in range(SIZE):
            value = board[row][col]
            if value == EMPTY:
                continue
            if not 1 <= value <= SIZE:
                return False

            box_index = (row // 3) * 3 + (col // 3)
            if value in row_seen[row] or value in col_seen[col] or value in box_seen[box_index]:
                return False

            row_seen[row].add(value)
            col_seen[col].add(value)
            box_seen[box_index].add(value)

    return True

def _find_solution(board, row=0, col=0):
    if row == SIZE:
        return True

    next_row, next_col = (row, col + 1) if col + 1 < SIZE else (row + 1, 0)

    if board[row][col] != EMPTY:
        return _find_solution(board, next_row, next_col)

    possible = list(range(1, SIZE + 1))
    random.shuffle(possible)

    for candidate in possible:
        if not is_safe(board, row, col, candidate):
            continue

        board[row][col] = candidate
        if _find_solution(board, next_row, next_col):
            return True
        board[row][col] = EMPTY

    return False


def fill_board(board):
    return _find_solution(board)


def is_unique_solution(board):
    solutions = 0

    def search(state, row=0, col=0):
        nonlocal solutions
        if solutions > 1:
            return

        if row == SIZE:
            solutions += 1
            return

        next_row, next_col = (row, col + 1) if col + 1 < SIZE else (row + 1, 0)

        if state[row][col] != EMPTY:
            search(state, next_row, next_col)
            return

        for candidate in range(1, SIZE + 1):
            if not is_safe(state, row, col, candidate):
                continue
            state[row][col] = candidate
            search(state, next_row, next_col)
            state[row][col] = EMPTY

    search(deep_copy(board))
    return solutions == 1


def remove_cells(board, clues):
    attempts = SIZE * SIZE - clues
    while attempts > 0:
        row = random.randrange(SIZE)
        col = random.randrange(SIZE)
        if board[row][col] != EMPTY:
            original = board[row][col]
            board[row][col] = EMPTY
            if not is_unique_solution(board):
                board[row][col] = original
            else:
                attempts -= 1


def generate_puzzle(clues=35):
    board = create_empty_board()
    fill_board(board)
    solution = deep_copy(board)
    puzzle_board = deep_copy(board)
    remove_cells(puzzle_board, clues)
    return puzzle_board, solution
