import 'package:flood_blast/app/app_language.dart';
import 'package:flutter/material.dart';
import '../../data/enums/app_enums.dart';
import '../theme/app_theme.dart';

class PriorityBadge extends StatelessWidget {
  final IncidentSeverity severity;

  const PriorityBadge({super.key, required this.severity});

  @override
  Widget build(BuildContext context) {
    final brightness = Theme.of(context).brightness;
    final badgeColor = AppSeverityStyle.background(severity, brightness);
    final label = context.tr(severity.name);

    return Semantics(
      label: label,
      child: Container(
        padding: const EdgeInsets.symmetric(
          horizontal: AppSpacing.sm + 2,
          vertical: AppSpacing.xs,
        ),
        decoration: BoxDecoration(
          color: badgeColor,
          borderRadius: BorderRadius.circular(AppRadii.pill),
        ),
        child: Row(
          mainAxisSize: MainAxisSize.min,
          children: [
            Icon(
              AppSeverityStyle.icon(severity),
              color: Colors.white,
              size: 12,
            ),
            const SizedBox(width: AppSpacing.xs),
            Text(
              label,
              style: const TextStyle(
                color: Colors.white,
                fontSize: 11,
                fontWeight: FontWeight.w700,
              ),
            ),
          ],
        ),
      ),
    );
  }
}
