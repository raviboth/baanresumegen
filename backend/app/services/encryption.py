"""Encryption utilities for securing sensitive values like API keys.

Uses Fernet symmetric encryption with a key stored in backend/.secret_key.
"""

import os
import stat
from pathlib import Path

from cryptography.fernet import Fernet

# Key file lives alongside the backend package root
_KEY_FILE = Path(__file__).resolve().parents[2] / ".secret_key"


def _get_or_create_key() -> bytes:
    """Read the Fernet key from disk, or generate and persist a new one.

    The key file is created with 600 permissions (owner read/write only).
    """
    if _KEY_FILE.exists():
        return _KEY_FILE.read_bytes().strip()

    key = Fernet.generate_key()
    _KEY_FILE.write_bytes(key)
    os.chmod(_KEY_FILE, stat.S_IRUSR | stat.S_IWUSR)  # 0o600
    return key


def _fernet() -> Fernet:
    return Fernet(_get_or_create_key())


def encrypt_value(plaintext: str | None) -> str | None:
    """Encrypt a plaintext string and return the Fernet token as a string.

    Returns None if *plaintext* is None, or an empty string if it is empty.
    """
    if plaintext is None:
        return None
    if plaintext == "":
        return ""
    return _fernet().encrypt(plaintext.encode()).decode()


def decrypt_value(ciphertext: str | None) -> str | None:
    """Decrypt a Fernet token back to the original plaintext.

    Returns None if *ciphertext* is None, or an empty string if it is empty.
    """
    if ciphertext is None:
        return None
    if ciphertext == "":
        return ""
    return _fernet().decrypt(ciphertext.encode()).decode()
