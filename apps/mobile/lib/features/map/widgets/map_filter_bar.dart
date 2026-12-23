import 'package:flood_blast/app/app_language.dart';
import 'package:flutter/material.dart';
import '../../../data/enums/app_enums.dart';
import '../../../shared/theme/app_theme.dart';
import '../../../shared/widgets/glass_surface.dart';

class MapFilterBar extends StatelessWidget {
  final IncidentCategory? selectedCategory;
  final ValueChanged<IncidentCategory?> onFilterChanged;

  const MapFilterBar({
    super.key,
    required this.selectedCategory,
    required this.onFilterChanged,
  });

  @override
  Widget build(BuildContext context) {
    return GlassSurface(
      margin: const EdgeInsets.fromLTRB(
        AppSpacing.md,
        AppSpacing.sm,
        AppSpacing.md,
        AppSpacing.xs,
      ),
      padding: const EdgeInsets.symmetric(
        horizontal: AppSpacing.sm,
        vertical: AppSpacing.xs + 2,
      ),
      borderRadius: BorderRadius.circular(AppRadii.xl),
      blurSigma: 12,
      child: SingleChildScrollView(
        scrollDirection: Axis.horizontal,
        child: Row(
          children: [
            _buildFilterChip(context, context.tr('all'), null),
            ...IncidentCategory.values.map(
              (category) => _buildFilterChip(
                context,
                context.tr(category.name),
                category,
              ),
            ),
          ],
        ),
      ),
    );
  }

  Widget _buildFilterChip(
    BuildContext context,
    String label,
    IncidentCategory? category,
  ) {
    final scheme = Theme.of(context).colorScheme;
    final isSelected = selectedCategory == category;

    return Padding(
      padding: const EdgeInsets.only(right: AppSpacing.sm),
      child: Semantics(
        button: true,
        selected: isSelected,
        label: label,
        child: FilterChip(
          label: Text(label),
          selected: isSelected,
          showCheckmark: true,
          selectedColor: scheme.primary,
          checkmarkColor: scheme.onPrimary,
          labelStyle: TextStyle(
            color: isSelected ? scheme.onPrimary : scheme.onSurface,
            fontWeight: isSelected ? FontWeight.w700 : FontWeight.w500,
          ),
          side: BorderSide(
            color: isSelected
                ? scheme.primary
                : scheme.outline.withValues(alpha: 0.25),
          ),
          shape: RoundedRectangleBorder(
            borderRadius: BorderRadius.circular(AppRadii.pill),
          ),
          materialTapTargetSize: MaterialTapTargetSize.padded,
          onSelected: (bool selected) {
            onFilterChanged(selected ? category : null);
          },
        ),
      ),
    );
  }
}
