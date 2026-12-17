from django.db import migrations

# (family, name) before -> (family, name) after. Timesheets key their project
# columns by project name, so a name change has to rewrite Sheet.data too.
CHANGES = [
    (("ESFA", "Hearing Aid"), ("MED", "Hearing Aid")),
    (("ESFA", "ESFA"), ("ESFA", "IT & Infrastructure")),
    (("KAVOSH", "Kavosh"), ("KAVOSH", "Kavosh series")),
    (("KAVOSH", "Captan 12"), ("KAVOSH", "Captan 12 & INDUCTAN")),
]


def apply_changes(apps, changes):
    Project = apps.get_model("sheets", "Project")
    ProjectFamily = apps.get_model("sheets", "ProjectFamily")
    Sheet = apps.get_model("sheets", "Sheet")

    renames = {}
    for (old_family, old_name), (new_family, new_name) in changes:
        project = Project.objects.filter(family__name=old_family, name=old_name).first()
        if project is None:
            continue
        family = ProjectFamily.objects.filter(name=new_family).first()
        project.family = family or ProjectFamily.objects.create(name=new_family)
        project.name = new_name
        project.save(update_fields=["family", "name"])
        if old_name != new_name:
            renames[old_name] = new_name

    if not renames:
        return

    changed = []
    for sheet in Sheet.objects.only("id", "data").iterator(chunk_size=200):
        rows = sheet.data or []
        if not any(isinstance(row, dict) and renames.keys() & row.keys() for row in rows):
            continue
        # Rebuild each row so the renamed column keeps its position.
        sheet.data = [
            {renames.get(key, key): value for key, value in row.items()}
            if isinstance(row, dict) else row
            for row in rows
        ]
        changed.append(sheet)
    Sheet.objects.bulk_update(changed, ["data"], batch_size=200)


def forwards(apps, schema_editor):
    apply_changes(apps, CHANGES)


def backwards(apps, schema_editor):
    apply_changes(apps, [(new, old) for old, new in CHANGES])


class Migration(migrations.Migration):

    dependencies = [
        ("sheets", "0060_user_financial_editor_group"),
    ]

    operations = [
        migrations.RunPython(forwards, backwards),
    ]
