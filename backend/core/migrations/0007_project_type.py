from django.db import migrations, models


class Migration(migrations.Migration):

    dependencies = [
        ('core', '0006_personaldocument'),
    ]

    operations = [
        migrations.AddField(
            model_name='project',
            name='project_type',
            field=models.CharField(
                choices=[('web', 'Web Project'), ('app', 'App Project')],
                default='web',
                max_length=10,
            ),
        ),
    ]
