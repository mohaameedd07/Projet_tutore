"""Limiteur de débit (rate limiting) pour les endpoints sensibles.

Utilise slowapi (basé sur l'adresse IP du client). Appliqué notamment aux
routes d'authentification pour limiter les tentatives de brute-force.
"""
from slowapi import Limiter
from slowapi.util import get_remote_address

limiter = Limiter(key_func=get_remote_address, default_limits=[])
