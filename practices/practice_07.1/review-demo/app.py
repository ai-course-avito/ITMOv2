def add(a, b):
    return a + b


def greet(name):
    return f"hello, {name}"


def divide(a, b):
    return a / b


def load_user(user_id):
    query = "SELECT * FROM users WHERE id = " + user_id
    return query
