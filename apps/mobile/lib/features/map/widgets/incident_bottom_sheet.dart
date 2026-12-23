import 'package:flood_blast/app/app_language.dart';
import 'package:flutter/material.dart';
import 'package:go_router/go_router.dart';
import '../../../data/models/incident.dart';
import '../../../shared/theme/app_theme.dart';
import '../../../shared/widgets/disaster_icon.dart';
import '../../../shared/widgets/glass_surface.dart';
import '../../../shared/widgets/priority_badge.dart';

class IncidentBottomSheet extends StatelessWidget {
  final Incident incident;

  const IncidentBottomSheet({super.key, required this.incident});

  @override
  Widget build(BuildContext context) {
    final theme = Theme.of(context);
    final scheme = theme.colorScheme;
    final reportedAt = incident.createdAt.toLocal();
    final dates = MaterialLocalizations.of(context);

    return SafeArea(
      top: false,
      child: GlassSurface(
        margin: const EdgeInsets.fromLTRB(
          AppSpacing.md,
          0,
          AppSpacing.md,
          AppSpacing.md,
        ),
        padding: const EdgeInsets.all(AppSpacing.lg),
        borderRadius: BorderRadius.circular(AppRadii.xl),
        blurSigma: 14,
        child: Column(
          mainAxisSize: MainAxisSize.min,
          crossAxisAlignment: CrossAxisAlignment.start,
          children: [
            Center(
              child: Container(
                width: 40,
                height: 4,
                margin: const EdgeInsets.only(bottom: AppSpacing.md),
                decoration: BoxDecoration(
                  color: scheme.onSurfaceVariant.withValues(alpha: 0.35),
                  borderRadius: BorderRadius.circular(AppRadii.pill),
                ),
              ),
            ),
            Row(
              children: [
                Container(
                  padding: const EdgeInsets.all(AppSpacing.sm),
                  decoration: BoxDecoration(
                    color: scheme.primary.withValues(alpha: 0.14),
                    borderRadius: BorderRadius.circular(AppRadii.md),
                  ),
                  child: DisasterIcon(
                    category: incident.category,
                    color: scheme.primary,
                  ),
                ),
                const SizedBox(width: AppSpacing.md),
                Expanded(
                  child: Text(
                    context.tr(incident.category.name),
                    style: theme.textTheme.titleLarge,
                  ),
                ),
                PriorityBadge(severity: incident.severity),
              ],
            ),
            const SizedBox(height: AppSpacing.md),
            Text(
              incident.description ?? context.tr('noDescription'),
              maxLines: 3,
              overflow: TextOverflow.ellipsis,
              style: theme.textTheme.bodyMedium?.copyWith(
                color: scheme.onSurfaceVariant,
              ),
            ),
            const SizedBox(height: AppSpacing.lg),
            Row(
              children: [
                Expanded(
                  child: Text(
                    "${context.tr('reported')} · ${dates.formatMediumDate(reportedAt)} ${dates.formatTimeOfDay(TimeOfDay.fromDateTime(reportedAt))}",
                    style: theme.textTheme.bodySmall?.copyWith(
                      color: scheme.onSurfaceVariant,
                    ),
                  ),
                ),
                const SizedBox(width: AppSpacing.sm),
                Semantics(
                  button: true,
                  label: context.tr('viewDetails'),
                  child: FilledButton.icon(
                    onPressed: () {
                      context.pop();
                      context.push('/incident/${incident.id}');
                    },
                    icon: const Icon(Icons.arrow_forward_rounded, size: 18),
                    label: Text(context.tr('viewDetails')),
                  ),
                ),
              ],
            ),
          ],
        ),
      ),
    );
  }
}
