from django.db import migrations
from esfa_eyes.models import default_financial_info

NEW_KEYS = ['montly_received_kia_elec', 'montly_received_pishtaz']


def add_monthly_receipts(apps, schema_editor):
    EsfaEyes = apps.get_model("esfa_eyes", "EsfaEyes")
    defaults = default_financial_info()
    for record in EsfaEyes.objects.all():
        for key in NEW_KEYS:
            record.financial_info.setdefault(key, defaults[key])
        record.save(update_fields=['financial_info'])


class Migration(migrations.Migration):

    dependencies = [
        ('esfa_eyes', '0014_add_international_backup_in_progress'),
    ]

    operations = [
        migrations.RunPython(add_monthly_receipts, migrations.RunPython.noop),
    ]
