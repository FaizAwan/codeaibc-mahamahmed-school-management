from django.urls import path
from core import api

urlpatterns = [
    # auth
    path("api/auth/login/", api.login_view),
    path("api/auth/logout/", api.logout_view),
    path("api/auth/me/", api.me_view),
    path("api/auth/signup/", api.signup_view),
    # super admin approvals
    path("api/superadmin/subpayments/<int:pid>/<str:decision>/", api.approve_subpayment),
    path("api/dashboard/", api.dashboard),
    # generic CRUD: /api/<module>/ and /api/<module>/<id>/
    path("api/<str:module>/", api.collection),
    path("api/<str:module>/<int:rid>/", api.item),
    path("api/<str:module>/<int:rid>/<str:action>/", api.item_action),
]