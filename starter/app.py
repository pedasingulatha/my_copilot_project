import sudoku_logic
from flask import Flask, jsonify, render_template, request

app = Flask(__name__)

# Keep a simple in-memory store for current puzzle and solution
CURRENT = {
    'puzzle': None,
    'solution': None,
    'difficulty': 'medium'
}


def get_clues_for_difficulty(difficulty):
    difficulty = (difficulty or 'medium').lower()
    if difficulty == 'easy':
        return 38
    if difficulty == 'hard':
        return 28
    return 32


def build_game_payload(difficulty=None, clues=None):
    difficulty = (difficulty or 'medium').lower()
    clues = clues if clues is not None else get_clues_for_difficulty(difficulty)
    puzzle, solution = sudoku_logic.generate_puzzle(int(clues))
    CURRENT['puzzle'] = puzzle
    CURRENT['solution'] = solution
    CURRENT['difficulty'] = difficulty
    return {
        'puzzle': puzzle,
        'solution': solution,
        'difficulty': CURRENT['difficulty'],
        'clues': int(clues)
    }


@app.route('/')
def index():
    return render_template('index.html')


@app.route('/new_game', methods=['GET', 'POST'])
@app.route('/new', methods=['GET', 'POST'])
def new_game():
    if request.method == 'POST':
        data = request.get_json(silent=True) or {}
        difficulty = data.get('difficulty', request.args.get('difficulty', 'medium'))
        clues = data.get('clues', request.args.get('clues'))
    else:
        difficulty = request.args.get('difficulty', 'medium')
        clues = request.args.get('clues')

    payload = build_game_payload(difficulty=difficulty, clues=clues)
    return jsonify(payload)


@app.route('/hint', methods=['GET'])
def hint():
    puzzle = CURRENT.get('puzzle')
    solution = CURRENT.get('solution')
    if not puzzle or solution is None:
        return jsonify({'error': 'No game in progress'}), 400

    for row in range(sudoku_logic.SIZE):
        for col in range(sudoku_logic.SIZE):
            if puzzle[row][col] == 0:
                puzzle[row][col] = solution[row][col]
                return jsonify({'row': row, 'col': col, 'value': solution[row][col]})

    return jsonify({'error': 'No empty cells remain'}), 400

@app.route('/validate', methods=['POST'])
def validate_board():
    data = request.json or {}
    board = data.get('board')
    if not board:
        return jsonify({'valid': False, 'error': 'Board is required'}), 400

    if not sudoku_logic.is_valid_board_state(board):
        return jsonify({'valid': False, 'error': 'Board contains conflicting values'})

    return jsonify({'valid': True})


@app.route('/check', methods=['POST'])
def check_solution():
    data = request.json or {}
    board = data.get('board')
    solution = CURRENT.get('solution')

    if solution is None:
        return jsonify({'error': 'No game in progress'}), 400

    if not sudoku_logic.is_valid_board_state(board):
        return jsonify({'valid': False, 'error': 'Board contains conflicting values'}), 200

    incorrect = []
    for i in range(sudoku_logic.SIZE):
        for j in range(sudoku_logic.SIZE):
            if board[i][j] != solution[i][j]:
                incorrect.append([i, j])
    return jsonify({'valid': True, 'incorrect': incorrect})

if __name__ == '__main__':
    app.run(debug=True)