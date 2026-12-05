from django.db import migrations

GROUP_NAME = "UserFinancialEditorGroup"
OBSOLETE_GROUP = "UserFinancialManager"  # hand-made predecessor, replaced by GROUP_NAME
CODENAMES = [
    "view_user",
    "change_user",
    "edit_user_manager_level_1",
    "edit_user_manager_level_2",
    "edit_user_staff_code",
    "edit_user_auto_hour_ID",
    "edit_user_payment_type",
    "edit_user_wage",
    "edit_user_remote_percentage",
    "edit_user_staff_group_tag",
    "edit_user_verifier_group_tags",
]


def create_group(apps, schema_editor):
    Group = apps.get_model("auth", "Group")
    Permission = apps.get_model("auth", "Permission")
    perms = list(Permission.objects.filter(content_type__app_label="sheets", codename__in=CODENAMES))
    assert len(perms) == len(CODENAMES), "missing permissions; run 0059 first"
    Group.objects.filter(name=OBSOLETE_GROUP).delete()
    group, _ = Group.objects.get_or_create(name=GROUP_NAME)
    group.permissions.set(perms)


def delete_group(apps, schema_editor):
    apps.get_model("auth", "Group").objects.filter(name=GROUP_NAME).delete()


class Migration(migrations.Migration):

    dependencies = [
        ("sheets", "0059_user_field_permissions"),
        ("auth", "0012_alter_user_first_name_max_length"),
    ]

    operations = [migrations.RunPython(create_group, delete_group)]
