from django.contrib.admin.sites import site
from django.contrib.auth.models import Permission
from django.test import RequestFactory, TestCase

from sheets.models import User


class UserFieldPermissionTests(TestCase):
	def setUp(self):
		self.admin = site._registry[User]
		self.editor = User.objects.create_user("editor", password="x", is_staff=True)
		self.editor.user_permissions.add(*Permission.objects.filter(
			codename__in=["view_user", "change_user", "edit_user_wage", "edit_user_staff_code"]
		))
		self.editor = User.objects.get(pk=self.editor.pk)  # drop perm cache

	def readonly_for(self, user):
		request = RequestFactory().get("/")
		request.user = user
		return set(self.admin.get_readonly_fields(request, user))

	def test_only_granted_fields_are_editable(self):
		readonly = self.readonly_for(self.editor)
		self.assertNotIn("wage", readonly)
		self.assertNotIn("staff_code", readonly)
		self.assertIn("account_number", readonly)
		self.assertIn("password", readonly)
		self.assertNotIn("is_superuser", readonly)  # excluded entirely, not shown

	def test_superuser_unrestricted(self):
		boss = User.objects.create_superuser("boss", password="x")
		self.assertNotIn("wage", self.readonly_for(boss))
		self.assertNotIn("account_number", self.readonly_for(boss))

	def test_partial_editor_cannot_import(self):
		request = RequestFactory().get("/")
		request.user = self.editor
		self.assertFalse(self.admin.has_import_permission(request))

	def test_post_ignores_readonly_fields(self):
		target = User.objects.create_user("target", account_number="111", wage=1)
		self.client.force_login(self.editor)
		resp = self.client.get(f"/admin/sheets/user/{target.pk}/change/")
		self.assertEqual(resp.status_code, 200)
		form = resp.context["adminform"].form
		data = {k: ("" if v is None else v) for k, v in form.initial.items() if k in form.fields}
		data.update(wage=500, account_number="999", staff_code="S1")
		resp = self.client.post(f"/admin/sheets/user/{target.pk}/change/", data)
		self.assertEqual(resp.status_code, 302, getattr(resp, "context", None) and resp.context["adminform"].form.errors)
		target.refresh_from_db()
		self.assertEqual((target.wage, target.staff_code, target.account_number), (500, "S1", "111"))
