import os


def read_file(path):
    return open(path).read()


def run(cmd):
    os.system(cmd)
