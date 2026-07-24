import pytest

from app import app, CURRENT


@pytest.fixture
def client():
    app.config['TESTING'] = True
    with app.test_client() as client:
        yield client


def test_index_renders_page(client):
    response = client.get('/')
    assert response.status_code == 200
    assert b'Sudoku Game' in response.data


def test_index_includes_new_ui_controls(client):
    response = client.get('/')
    html = response.get_data(as_text=True)
    assert 'id="difficulty-selector"' in html
    assert 'id="game-timer"' in html
    assert 'id="hint-button"' in html
    assert 'id="check-button"' in html
    assert 'id="theme-toggle"' in html
    assert 'id="scoreboard-table"' in html


def test_new_game_returns_puzzle(client):
    response = client.get('/new?clues=40')
    assert response.status_code == 200
    payload = response.get_json()
    assert 'puzzle' in payload
    assert len(payload['puzzle']) == 9


def test_new_game_accepts_difficulty_param(client):
    response = client.get('/new?difficulty=hard')
    assert response.status_code == 200
    payload = response.get_json()
    assert payload['difficulty'] == 'hard'


def test_hint_returns_coord_and_value(client):
    CURRENT['puzzle'] = [[0] * 9 for _ in range(9)]
    CURRENT['solution'] = [[(row + col) % 9 + 1 for col in range(9)] for row in range(9)]
    response = client.get('/hint')
    assert response.status_code == 200
    payload = response.get_json()
    assert {'row', 'col', 'value'} <= payload.keys()


def test_check_solution_requires_active_game(client):
    CURRENT['solution'] = None
    response = client.post('/check', json={'board': [[0] * 9 for _ in range(9)]})
    assert response.status_code == 400
    assert response.get_json()['error'] == 'No game in progress'


def test_validate_board_detects_invalid_state(client):
    invalid_board = [[1, 1, 0, 0, 0, 0, 0, 0, 0] for _ in range(9)]
    response = client.post('/validate', json={'board': invalid_board})
    assert response.status_code == 200
    payload = response.get_json()
    assert payload['valid'] is False
    assert 'error' in payload


def test_check_solution_reports_invalid_board_state(client):
    CURRENT['solution'] = [[(row + col) % 9 + 1 for col in range(9)] for row in range(9)]
    invalid_board = [[1, 1, 0, 0, 0, 0, 0, 0, 0] for _ in range(9)]
    response = client.post('/check', json={'board': invalid_board})
    assert response.status_code == 200
    payload = response.get_json()
    assert payload['valid'] is False
    assert 'error' in payload
