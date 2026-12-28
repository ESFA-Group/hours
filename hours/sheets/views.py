from django.views.generic.base import TemplateView, View
from django.http import HttpResponse, JsonResponse, FileResponse, Http404
from django.core.exceptions import PermissionDenied
from django.conf import settings
from pathlib import Path, PurePosixPath
from django.utils.decorators import method_decorator
from sheets.customDecorators import *
from django.db import transaction
from django.db.models import Q, QuerySet
from django.core.files.storage import default_storage
from django.core.management import call_command
from multiprocessing import Process
import uuid
from .task_utils import set_task_status, is_any_task_running, get_task_status
from rest_framework.response import Response
from rest_framework.status import (
	HTTP_200_OK,
	HTTP_400_BAD_REQUEST,
	HTTP_418_IM_A_TEAPOT,
	HTTP_404_NOT_FOUND,
	HTTP_409_CONFLICT,
	HTTP_503_SERVICE_UNAVAILABLE,
	HTTP_500_INTERNAL_SERVER_ERROR,
)

import pandas as pd
import numpy as np
import io
import json
import jdatetime as jdt
import openpyxl
import xlsxwriter.utility
from io import BytesIO

from sheets.models import Sheet, User
from sheets.api_views import MonthlyReportApiView, InfoApiView
import copy


def drop_zero_columns(df: pd.DataFrame, keep=("Total", "total")) -> pd.DataFrame:
	"""Drop columns that sum to zero across every row (e.g. projects nobody worked on)."""
	zero = [
		c for c in df.columns
		if c not in keep and pd.to_numeric(df[c], errors="coerce").fillna(0).eq(0).all()
	]
	return df.drop(columns=zero)

class JSONResponseMixin:
	"""
	A mixin that can be used to render a JSON response.
	"""

	def render_to_json_response(self, context, **response_kwargs):
		"""
		Returns a JSON response, transforming 'context' to make the payload.
		"""
		return JsonResponse(self.get_data(context), **response_kwargs)

	def get_data(self, context):
		"""
		Returns an object that will be serialized as JSON by json.dumps().
		"""
		# Ensure that arbitrary objects -- such as Django model
		# instances or querysets -- can be serialized as JSON.
		return context


@method_decorator(decorators, name="dispatch")
class BaseView(JSONResponseMixin, TemplateView):
	template_name = ""
	extra_context = None

	def render_to_response(self, context):
		# Look for a 'format=json' GET argument
		if self.request.GET.get("format") == "json":
			return self.render_to_json_response(context)
		else:
			return super().render_to_response(context)

	def get_context_data(self, *args, **kwargs):
		context = super(BaseView, self).get_context_data(*args, **kwargs)
		if self.extra_context:
			context.update(self.extra_context)
		context.update(self.get_context())
		return context

	def get_context(self) -> dict:
		"""
		adds custom context to response
		can be overridden in children classes
		"""
		context = dict()
		return context


class HomePageView(BaseView):
	template_name = "home.html"


class HoursView(BaseView):
	template_name = "hours.html"


@method_decorator([hours_verifier_required], name="dispatch")
class VerifyHoursView(BaseView):
	template_name = "verify_hours_panel.html"

@method_decorator([supremehours_verifier_required], name="dispatch")
class SupremeverifyHoursView(BaseView):
	template_name = "supreme_verify_hours_panel.html"


class PersonalInfoView(BaseView):
	template_name = "personal_info.html"

	def post(self, request):
		context = {}
		if request.POST.get("saveUserData"):
			self.save_user_data(request)
			context = {"submitted": True}
			return super(TemplateView, self).render_to_response(context)

	def save_user_data(self, request):
		request.user.first_name = request.POST.get("firstName", "")
		request.user.last_name = request.POST.get("lastName", "")
		request.user.first_name_p = request.POST.get("firstNameP", "")
		request.user.last_name_p = request.POST.get("lastNameP", "")
		request.user.national_ID = request.POST.get("nationalID", "")
		request.user.dob = request.POST.get("dob", "")
		request.user.email = request.POST.get("email", "")
		request.user.mobile1 = request.POST.get("mobile1", "")
		request.user.mobile2 = request.POST.get("mobile2", "")
		request.user.emergency_phone = request.POST.get("emergencyPhone", "")
		request.user.address = request.POST.get("address", "")
		request.user.laptop_info = request.POST.get("laptopInfo", "")
		request.user.bank_name = request.POST.get("bankName", "")
		request.user.card_number = request.POST.get("cardNumber", "")
		request.user.account_number = request.POST.get("accountNumber", "")
		request.user.SHEBA_number = request.POST.get("SHEBANumber", "")
		if request.FILES.get("personalImage"):
			personal_image = request.FILES["personalImage"]
			request.user.personal_image.save(personal_image.name, personal_image)
		if request.FILES.get("nationalIDFrontImage"):
			national_ID_front_image = request.FILES["nationalIDFrontImage"]
			request.user.national_ID_front_image.save(
				national_ID_front_image.name, national_ID_front_image
			)
		if request.FILES.get("nationalIDBackImage"):
			national_ID_back_image = request.FILES["nationalIDBackImage"]
			request.user.national_ID_back_image.save(
				national_ID_back_image.name, national_ID_back_image
			)
		if request.FILES.get("birthCertFirstPage"):
			birth_cert_first_page = request.FILES["birthCertFirstPage"]
			request.user.birth_cert_first_page.save(
				birth_cert_first_page.name, birth_cert_first_page
			)
		if request.FILES.get("birthCertChangesPage"):
			birth_cert_changes_page = request.FILES["birthCertChangesPage"]
			request.user.birth_cert_changes_page.save(
				birth_cert_changes_page.name, birth_cert_changes_page
			)
		if request.FILES.get("studentCard"):
			student_card = request.FILES["studentCard"]
			request.user.student_card.save(student_card.name, student_card)
		if request.FILES.get("militaryServiceCard"):
			military_service_card = request.FILES["militaryServiceCard"]
			request.user.military_service_card.save(
				military_service_card.name, military_service_card
			)
		request.user.save()


class DailyReport(BaseView):
	template_name = "daily_report.html"

	def post(self, request):
		context = {}
		if request.POST.get("saveUserData"):
			self.save_user_data(request)
			context = {"submitted": True}
			return super(TemplateView, self).render_to_response(context)

@method_decorator([daily_report_manager_required], name="dispatch")
class DailyReportManagement(BaseView):
	template_name = "daily_report_management.html"

	# def get_context_data(self, **kwargs):
	#     """
	#     Override this method to add context to the template.
	#     """
	#     context = super().get_context_data(**kwargs)
		
	#     if self.request.user.is_staff:
	#         user_role = 'admin'
	#     elif self.request.user.groups.filter(name='Manager').exists():
	#         user_role = 'manager'
	#     else:
	#         user_role = 'user'
		
	#     context['user_role'] = user_role
		
	#     return context    
		
	def post(self, request):
		context = {}
		if request.POST.get("saveUserData"):
			self.save_user_data(request)
			context = {"submitted": True}
			return super(TemplateView, self).render_to_response(context)


class HoursInfoView(BaseView):
	template_name = "hours_info.html"


@method_decorator([project_report_manager_required], name="dispatch")
class ReportsView(BaseView):
	template_name = "reports.html"


@method_decorator([payment_manager_required], name="dispatch")
class PaymentHandleView(BaseView):
	template_name = "payment.html"


class FoodFormView(BaseView):
	template_name = "food_form.html"


@method_decorator([food_manager_required], name="dispatch")
class FoodDataView(BaseView):
	template_name = "food_data.html"


@method_decorator([project_report_manager_required], name="dispatch")
class DetailedReportView(View):

	def get(self, request):

		year = request.GET.get("year")
		month = request.GET.get("month")
		sheets = MonthlyReportApiView.get_report_sheet_queryset(
			year, month, include_new_approval=False
		)
		active_user_rows = MonthlyReportApiView.get_active_user_report_rows()
		user_name_map = {
			row["id"]: MonthlyReportApiView.full_name_from_row(row)
			for row in active_user_rows
		}

		sheets = list(sheets)
		# A project column is kept only if someone logged time on it this month.
		project_totals = pd.Series(dtype="float64")
		for sheet in sheets:
			tmp = copy.copy(sheet)
			tmp.data = copy.deepcopy(sheet.data)  # normalize mutates; keep export raw
			MonthlyReportApiView.normalize_sheet_data_for_report(tmp)
			project_totals = project_totals.add(
				MonthlyReportApiView.get_sum(tmp), fill_value=0
			)
		used_projects = set(project_totals[project_totals != 0].index)

		buffer = io.BytesIO()
		writer = pd.ExcelWriter(buffer, engine="xlsxwriter")
		for sheet in sheets:
			df = pd.DataFrame(sheet.data)
			df = df.drop(columns=[
				c for c in df.columns
				if c not in InfoApiView.NON_PROJECT_COLUMNS and c not in used_projects
			])
			sheet_name = user_name_map.get(sheet.user_id, "Deleted User")[:31]
			df.to_excel(writer, sheet_name=sheet_name)
		writer.close()

		response = HttpResponse(
			buffer.getvalue(),
			content_type="application/vnd.openxmlformats-officedocument.spreadsheetml.sheet",
		)
		response["Content-Disposition"] = (
			f"attachment; filename=detailed_report_{year}_{month}.xlsx"
		)
		return response


@method_decorator([project_report_manager_required], name="dispatch")
class MainReportView(View):

	def get(self, request):

		year = request.GET.get("year")
		month = request.GET.get("month")
		sheets = list(MonthlyReportApiView.get_report_sheet_queryset(year, month))
		active_user_rows = MonthlyReportApiView.get_active_user_report_rows()
		user_name_map = {
			row["id"]: MonthlyReportApiView.full_name_from_row(row)
			for row in active_user_rows
		}
		user_wage_map = {row["id"]: row.get("wage", 0) or 0 for row in active_user_rows}
		staff_codes = {user_name_map[r["id"]]: r["staff_code"] for r in active_user_rows}
		sheet_user_ids = {sheet.user_id for sheet in sheets if sheet.user_id}
		sheetless_users = [
			row for row in active_user_rows if row["id"] not in sheet_user_ids
		]

		hours, payments = MonthlyReportApiView.get_sheet_sums(
			sheets,
			sheetless_users,
			user_name_map=user_name_map,
			user_wage_map=user_wage_map,
			# Excel stores durations as fractions of a day; "[h]:mm" displays them.
			formatter=lambda minutes: minutes / 1440,
		)
		hours_df = pd.DataFrame(hours).transpose()
		hours_df = hours_df.reindex(np.roll(hours_df.index, 1))
		payments_df = pd.DataFrame(payments).transpose()
		hours_df = drop_zero_columns(hours_df)
		payments_df = payments_df.drop(
			columns=[c for c in payments_df.columns if c not in hours_df.columns],
			errors="ignore",
		)

		buffer = io.BytesIO()
		writer = pd.ExcelWriter(buffer, engine="xlsxwriter")
		self.write_report_sheet(writer, hours_df, "hours", "[h]:mm", staff_codes)
		self.write_report_sheet(writer, payments_df, "payments", "#,##0", staff_codes)
		writer.close()

		response = HttpResponse(
			buffer.getvalue(),
			content_type="application/vnd.openxmlformats-officedocument.spreadsheetml.sheet",
		)
		response["Content-Disposition"] = (
			f"attachment; filename=main_report_{year}_{month}.xlsx"
		)
		return response

	@staticmethod
	def write_report_sheet(writer, df, sheet_name, num_format, staff_codes):
		"""Projects, then Total, then a live =SUM() of the projects, all as real numbers
		so Excel's status bar sums any selection."""
		df = df.fillna(0)
		df = df[[c for c in df.columns if c != "Total"] + ["Total"]].astype(float)
		df.to_excel(writer, sheet_name=sheet_name, startcol=1)  # column A = staff code
		ws = writer.sheets[sheet_name]
		fmt = writer.book.add_format({"num_format": num_format})
		ws.set_column(2, len(df.columns) + 2, 12, fmt)
		col = len(df.columns) + 2
		last_project = xlsxwriter.utility.xl_col_to_name(len(df.columns))
		ws.write(0, 0, "Staff Code")
		ws.write(0, col, "Manual Total")
		for r, name in enumerate(df.index, start=1):
			ws.write(r, 0, staff_codes.get(name, ""))
			ws.write_formula(r, col, f"=SUM(C{r + 1}:{last_project}{r + 1})", fmt)


@method_decorator([project_report_manager_required], name="dispatch")
class UsersMonthlyReportView(View):

	def get(self, request):

		year = request.GET.get("year")
		users = User.objects.filter(is_active=True).values("id", "first_name", "last_name")
		data = dict()
		for u in users:
			sheets = Sheet.objects.filter(year=year, user_id=u["id"]).values("month", "total")
			data[MonthlyReportApiView.full_name_from_row(u)] = {
				sheet["month"]: round(sheet["total"] / 60, 2) for sheet in sheets
			}

		df = pd.DataFrame(data)
		df = df.transpose()
		df = df[sorted(df)]
		df = drop_zero_columns(df)
		df["total"] = df.sum(axis=1)

		buffer = io.BytesIO()
		writer = pd.ExcelWriter(buffer, engine="xlsxwriter")
		df.to_excel(writer, sheet_name="hours")
		writer.close()

		response = HttpResponse(
			buffer.getvalue(),
			content_type="application/vnd.openxmlformats-officedocument.spreadsheetml.sheet",
		)
		response["Content-Disposition"] = (
			f"attachment; filename=users_monthly_report_{year}.xlsx"
		)
		return response


@method_decorator([project_report_manager_required], name="dispatch")
class ProjectsYearlyReportView(View):

	def get(self, request):

		year = request.GET.get("year")
		d = dict()
		for i in range(1, 13):
			qs = Sheet.objects.filter(month=i, year=year).only(
				"id", "user", "year", "month", "data", "submitted"
			)
			d[i] = self.get_info(qs).to_dict()

		for month, data in d.items():
			for prj, minute in data.items():
				d[month][prj] = round(minute / 60, 2)

		df = pd.DataFrame(d)
		df = df.transpose()
		df = drop_zero_columns(df)
		df["total"] = df.sum(axis=1)
		df.loc["total"] = df.sum()

		buffer = io.BytesIO()
		writer = pd.ExcelWriter(buffer, engine="xlsxwriter")
		df.to_excel(writer, sheet_name="hours")
		writer.close()

		response = HttpResponse(
			buffer.getvalue(),
			content_type="application/vnd.openxmlformats-officedocument.spreadsheetml.sheet",
		)
		response["Content-Disposition"] = (
			f"attachment; filename=projects_yearly_report_{year}.xlsx"
		)
		return response

	def get_info(self, queryset: QuerySet) -> pd.Series:
		if not queryset.count():
			return pd.Series(dtype="float64")
		df_all = pd.DataFrame()
		for sheet in queryset:
			MonthlyReportApiView.normalize_sheet_data_for_report(sheet)
			df = sheet.transform()
			if "Hours" not in df:
				continue
			if "Auto Hours" not in df:
				continue
			df.drop(
				["Day", "WeekDay", "Hours", "Auto Hours", "Remote", "Mission", "Forget", "Rest", "Note Hours"],
				axis=1,
				errors="ignore",
				inplace=True,
			)
			df = df.apply(pd.to_numeric, errors="coerce").fillna(0)
			df_all = df_all.add(df, fill_value=0)
		return df_all.sum()


@method_decorator([payment_manager_required], name="dispatch")
class PaymentExportView(View):

	def post(self, request):
		ids = json.loads(request.POST.get("IDs"))
		month_names_en = jdt.date.j_months_en
		month_names_fa = jdt.date.j_months_fa
		payment_method = request.POST.get("paymentMethod")
		payment_type = request.POST.get("paymentType")
		year = int(request.POST.get("year"))
		month = int(request.POST.get("month"))
		export_type = request.POST.get("exportType")
		string = str()
		melli_count = 0
		for i in ids:
			user = User.objects.get(pk=i)
			sheet = Sheet.objects.get(user=user, month=month, year=year)
			amount = (
				sheet.get_base_payment()
				if payment_type == "base"
				else sheet.get_complementary_payment()
			)
			amount = int(amount)
			match export_type:
				case "default":
					string = self.fill_default_export(
						string,
						payment_method,
						month_names_en,
						user,
						amount,
						month,
						year,
					)
				case "melli2":
					melli_count += 1
					string += self.fill_melli_new_export(
						payment_method,
						user,
						amount,
						melli_count
				)
				case "melli":
					string = self.fill_melli_export(
						string,
						payment_method,
						user,
						amount,
					)
				case "sepah":
					string = self.fill_sepah_export(
						string,
						payment_method,
						month_names_fa,
						user,
						amount,
						month,
						year,
					)
					
		if export_type == "melli":
			file_name = f"{export_type}_{year}_{month}.txt"
			buffer = io.StringIO(string)
			response = HttpResponse(buffer.getvalue(), content_type="text/plain")
			response["Content-Disposition"] = f"attachment; filename={file_name}"
			return response
		
		file_name = f"{export_type}_{year}_{month}.xlsx"
		wb = openpyxl.Workbook()
		ws = wb.active
		
		if export_type == "melli2":
			header = [
				"ردیف",
				"مبلغ (ریال)",
				"شماره حساب ملی / شبا مقصد",
				"نام گیرنده",
				"بابت",
				"شناسه واریز (اختیاری - حداکثر 35 کاراکتر)",
				"کد ملی (اختیاری)",
			]
			ws.append(header)
			
		elif export_type == "sepah":
			header = [
				"شماره شبای مقصد",
				"مبلغ واریز(ریال)",
				"شرح مقصد",
				"شناسه واریز/شماره قبض",
			]
			ws.append(header)

		for _, line in enumerate(string.splitlines(), start=1):
			columns = line.split(",")
			ws.append(columns)

		# Save the workbook to an in-memory buffer
		buffer = BytesIO()
		wb.save(buffer)
		buffer.seek(0)

		# Prepare the response
		response = HttpResponse(
			buffer,
			content_type="application/vnd.openxmlformats-officedocument.spreadsheetml.sheet",
		)

		response["Content-Disposition"] = f"attachment; filename={file_name}"
		return response

	def fill_default_export(
		self, string, payment_method, month_names, user, amount, month, year
	):
		if payment_method == "AN":  # account number
			string += f"{user.account_number},{amount},salary {month_names[month - 1]} {year}\n"
		elif payment_method == "SN":
			string += f"{user.SHEBA_number},{amount},{user.first_name},{user.last_name},salary {month_names[month - 1]} {year},\n"
		return string

	def fill_melli_export(self, string, payment_method, user, amount):
		if payment_method == "AN":
			string += f"{amount} , {user.account_number} , 1 , {user.first_name} {user.last_name}\n"
		elif payment_method == "SN":
			string += (
				f"{amount},IR{user.SHEBA_number},1,{user.first_name} {user.last_name}\n"
			)
		return string

	def fill_melli_new_export(self, payment_method, user, amount, count):
		name_p = f"{user.first_name_p} {user.last_name_p}"
		if payment_method == "AN":
			return f"{count},{amount},{user.account_number},{name_p},حقوق,,{user.national_ID}\n"
		elif payment_method == "SN":
			return f"{count},{amount},IR{user.SHEBA_number},{name_p},حقوق,,{user.national_ID}\n"
		return ""

	def fill_sepah_export(
		self, string, payment_method, month_names, user, amount, month, year
	):
		if payment_method == "AN":
			string += f"{user.account_number},{amount},بابت حقوق {month_names[month - 1]} ماه {year},\n"
		elif payment_method == "SN":
			string += f"{user.SHEBA_number},{amount},بابت حقوق {month_names[month - 1]} ماه {year},\n"
		return string


@method_decorator([payment_manager_required], name="dispatch")
class PaymentExcelExportView(View):

	def post(self, request, year: str, month: str):
		sheets = Sheet.objects.filter(year=year, month=month, user__is_active=True)

		payments_info = []
		for sheet in sheets:
			if sheet.user == None:
				continue
			payment_info = {
				"userID": sheet.user_id,
				"user": sheet.user.get_full_name(),
				"firstNamePersian": sheet.user.first_name_p,
				"lastNamePersian": sheet.user.last_name_p,
				"staffCode": sheet.user.staff_code,
				"bankName": sheet.user.bank_name,
			}
			payment_info.update(sheet.get_payment_info())

			payments_info.append(payment_info)

		df = pd.DataFrame(payments_info)

		# Follow the column selection made on the payment page. userID is always
		# kept so the file can still be re-imported; the Persian name columns
		# travel with the "user" column.
		try:
			selected = json.loads(request.POST.get("columns", "[]"))
		except (ValueError, TypeError):
			selected = []
		if selected:
			keep = set(selected) | {"userID"}
			if "user" in keep:
				keep |= {"firstNamePersian", "lastNamePersian"}
			df = df[[c for c in df.columns if c in keep]]

		buffer = io.BytesIO()
		writer = pd.ExcelWriter(buffer, engine="xlsxwriter")
		df.to_excel(writer, sheet_name="hours", index=False)
		writer.close()

		response = HttpResponse(
			buffer.getvalue(),
			content_type="application/vnd.openxmlformats-officedocument.spreadsheetml.sheet",
		)
		response["Content-Disposition"] = (
			f"attachment; filename=payment_report_{year}_{month}.xlsx"
		)
		return response


@method_decorator([payment_manager_required], name="dispatch")
class PaymentExcelImportView(View):

	def post(self, request, year: str, month: str):

		file = request.FILES["file"]
		df = pd.read_excel(file)
		df.fillna(0, inplace=True)

		not_found_name = []
		bad_reward_base = []

		# One query for every sheet this upload can touch, instead of a lookup per row.
		sheet_ids = set(
			Sheet.objects.filter(year=year, month=month, user__isnull=False)
			.values_list("user_id", flat=True)
		)

		# Everything below goes in ONE transaction. Previously each row did ~3+
		# separate saves (each Sheet.save() also re-ran the pandas transform), and
		# with SQLite every autocommit is an fsync -- instant on a local SSD but
		# minutes in total on the server's disk.
		# The payment fields don't feed mean/total/addition_3_reward, so plain
		# queryset updates are safe and skip Sheet.save()'s recompute.
		with transaction.atomic():
			for _, row in df.iterrows():
				row = row.to_dict()
				try:
					user_id = int(row["userID"])
				except (KeyError, TypeError, ValueError):
					user_id = None
				if user_id not in sheet_ids:
					not_found_name.append(
						{"name": row.get("user", ""), "user_id": row.get("userID")}
					)
					continue

				reward_base = None
				if "rewardBase" in row:
					try:
						reward_base = int(str(row["rewardBase"]).replace(",", "").split(".")[0] or 0)
					except (TypeError, ValueError):
						bad_reward_base.append({"name": row.get("user", ""), "user_id": user_id})
						continue

				# Carried forward to the user and their later sheets this year.
				shared = {
					"wage": row["wage"],
					"base_payment": row["basePayment"],
					"reduction1": row["reduction1"],
					"reduction2": row["reduction2"],
					"addition1": row["addition1"],
				}

				Sheet.objects.filter(user_id=user_id, year=year, month=month).update(
					**shared,
					reduction3=row["reduction3"],
					food_reduction=row["food_reduction"],
					addition2=row["addition2"],
					payment_status=row["paymentStatus"],
				)
				User.objects.filter(pk=user_id).update(**shared)
				Sheet.objects.filter(user_id=user_id, year=year, month__gt=month).update(**shared)

				# Only changed reward rates carry forward, including later years.
				# save() recomputes addition_3_reward for each affected sheet.
				if reward_base is not None and Sheet.objects.filter(
					user_id=user_id, year=year, month=month
				).exclude(reward_base=reward_base).exists():
					User.objects.filter(pk=user_id).update(reward_base=reward_base)
					for sheet in Sheet.objects.filter(user_id=user_id).filter(
						Q(year__gt=year) | Q(year=year, month__gte=month)
					):
						sheet.reward_base = reward_base
						sheet.save(update_fields=["reward_base"])

		response_data = {
			"message": "success",
			"users_not_found": not_found_name,
			"invalid_reward_base": bad_reward_base,
		}

		return JsonResponse(response_data)

@method_decorator([payment_manager_required], name="dispatch")
class HoursExcelImportView(View):
	def post(self, request, year: str, month: str):
		if is_any_task_running():
			return JsonResponse({"status": "error", "message": "Another import is already in progress. Please wait."}, status=HTTP_409_CONFLICT)

		uploaded = request.FILES['file']
		path = default_storage.save(uploaded.name, uploaded)
		path = default_storage.path(path)
		
		task_id = str(uuid.uuid4())
		set_task_status(task_id, 'running', 'Import started')

		# Pass year and month as arguments to the management command
		process = Process(target=call_command, args=('import_hours', path, year, month), kwargs={'task_id': task_id})
		process.start()
		
		return JsonResponse({
			"status": "import started", 
			"task_id": task_id,
			"file": uploaded.name, 
			"year": year, 
			"month": month
		}, status=HTTP_200_OK)

class ImportStatusView(View):
	def get(self, request, task_id):
		status_data = get_task_status(task_id)
		return JsonResponse(status_data)

@method_decorator(decorators, name="dispatch")
class MediaServeView(View):
	"""
	Serve files from MEDIA_ROOT through Django.

	django.conf.urls.static.static() only wires up media URLs when DEBUG is
	True, so in production nothing routed /media/<path> and the web
	server answered with its own 404. These files are personal documents
	(national ID cards, birth certificates, ...) so they must never be served
	anonymously anyway - access is restricted to the owner of the file and to
	staff/superusers.
	"""

	def get(self, request, path):
		full_path = Path(settings.MEDIA_ROOT).joinpath(path)
		media_root = Path(settings.MEDIA_ROOT).resolve()
		try:
			# resolve() also collapses any ".." the client sneaked into the path
			resolved = full_path.resolve(strict=True)
		except (OSError, ValueError):
			raise Http404("Media file not found")
		if media_root not in resolved.parents or not resolved.is_file():
			raise Http404("Media file not found")

		if not self.can_access(request.user, path):
			raise PermissionDenied

		return FileResponse(resolved.open("rb"))

	@staticmethod
	def can_access(user, path) -> bool:
		if user.is_staff or user.is_superuser:
			return True
		# personal documents live under MEDIA_ROOT/personal/<username>/
		parts = PurePosixPath(path).parts
		if len(parts) >= 2 and parts[0] == "personal":
			return parts[1] == user.username
		return True
