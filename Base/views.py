from rest_framework.decorators import api_view, throttle_classes
from rest_framework.throttling import AnonRateThrottle
from django.views.decorators.csrf import ensure_csrf_cookie
from django.http import JsonResponse
from django.core.cache import cache
from rest_framework import permissions, viewsets
from google.genai.errors import ClientError
from .serializers import EducationSerializer,ExperienceSerializer,ProjectSerializer,CertificateSerializer,PublicationSerializer,AchievementSerializer
from .models import Education,Experience,Project,Certificate,Publication,Achievement
from .chatbot import runApp
from datetime import datetime, timezone
import logging
import os
import re
logger = logging.getLogger(__name__)

MAX_MESSAGE_LENGTH = 1000
MAX_HISTORY_ENTRIES = 6  # last 3 exchanges (user + model each)
GLOBAL_DAILY_LIMIT = int(os.getenv('CHATBOT_GLOBAL_DAILY_LIMIT', '100'))
INVISIBLE_CHARS = re.compile(r'[\u200B-\u200D\u2060\uFEFF]')
DAILY_LIMIT_MESSAGE = 'The assistant has reached its daily limit, please try again tomorrow.'


class ChatbotThrottle(AnonRateThrottle):
    scope = 'chatbot'  # per-visitor limit, rate set in settings


def global_limit_reached():
    # Counted in the view (not as a DRF throttle) so requests already
    # rejected by the per-visitor limit don't use up the global quota.
    key = f"chatbot_global_{datetime.now(timezone.utc):%Y-%m-%d}"
    cache.add(key, 0, timeout=60 * 60 * 48)
    return cache.incr(key) > GLOBAL_DAILY_LIMIT


@api_view(['POST'])
@throttle_classes([ChatbotThrottle])
def chatbot_response(request):
    user_message = request.data.get('message') if isinstance(request.data, dict) else None
    if not isinstance(user_message, str):
        return JsonResponse({'error': 'Please type a message.'}, status=400)

    user_message = INVISIBLE_CHARS.sub('', user_message).strip()
    if not user_message:
        return JsonResponse({'error': 'Please type a message.'}, status=400)
    if len(user_message) > MAX_MESSAGE_LENGTH:
        return JsonResponse({'error': f'Please keep your message under {MAX_MESSAGE_LENGTH} characters.'}, status=400)

    if global_limit_reached():
        return JsonResponse({'error': DAILY_LIMIT_MESSAGE}, status=429)

    history = request.session.get('chat_history', [])[-MAX_HISTORY_ENTRIES:]
    try:
        response = runApp(user_message, history)
    except ClientError as e:
        if e.code == 429:  # Gemini quota used up
            logger.warning("Gemini quota exhausted")
            return JsonResponse({'error': DAILY_LIMIT_MESSAGE}, status=503)
        logger.exception("Chatbot request failed")
        return JsonResponse({'error': 'The assistant is unavailable right now. Please try again later.'}, status=503)
    except Exception:
        logger.exception("Chatbot request failed")
        return JsonResponse({'error': 'The assistant is unavailable right now. Please try again later.'}, status=503)

    history.append({'role': 'user', 'parts': [user_message]})
    history.append({'role': 'model', 'parts': [response]})
    request.session['chat_history'] = history[-MAX_HISTORY_ENTRIES:]
    return JsonResponse({'response': response})

@ensure_csrf_cookie
@api_view(['GET'])
def get_csrf_token(request):
    return JsonResponse({'csrfToken': request.META.get('CSRF_COOKIE')})

class EducationViewSet(viewsets.ModelViewSet):
    queryset=Education.objects.all()
    serializer_class=EducationSerializer
    permission_classes=[permissions.IsAuthenticatedOrReadOnly]

class ExperienceViewSet(viewsets.ModelViewSet):
    queryset=Experience.objects.all()
    serializer_class=ExperienceSerializer
    permission_classes=[permissions.IsAuthenticatedOrReadOnly]

class ProjectViewSet(viewsets.ModelViewSet):
    queryset=Project.objects.all()
    serializer_class=ProjectSerializer
    permission_classes=[permissions.IsAuthenticatedOrReadOnly]

class CertificateViewSet(viewsets.ModelViewSet):
    queryset=Certificate.objects.all()
    serializer_class=CertificateSerializer
    permission_classes=[permissions.IsAuthenticatedOrReadOnly]

class PublicationViewSet(viewsets.ModelViewSet):
    queryset=Publication.objects.all()
    serializer_class=PublicationSerializer
    permission_classes=[permissions.IsAuthenticatedOrReadOnly]

class AchievementViewSet(viewsets.ModelViewSet):
    queryset=Achievement.objects.all()
    serializer_class=AchievementSerializer
    permission_classes=[permissions.IsAuthenticatedOrReadOnly]