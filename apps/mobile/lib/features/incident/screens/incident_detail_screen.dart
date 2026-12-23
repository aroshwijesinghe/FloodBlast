import 'package:flood_blast/shared/widgets/language_switcher.dart';
import 'package:flood_blast/app/app_language.dart';
import 'package:flutter/material.dart';
import 'package:flutter_bloc/flutter_bloc.dart';
import 'package:cached_network_image/cached_network_image.dart';
import '../bloc/incident_bloc.dart';
import '../bloc/incident_event.dart';
import '../bloc/incident_state.dart';
import '../../../shared/theme/app_theme.dart';
import '../../../shared/widgets/connection_status_bar.dart';
import '../../../shared/widgets/glass_surface.dart';
import '../../../shared/widgets/loading_shimmer.dart';
import '../../../shared/widgets/severity_badge.dart';

class IncidentDetailScreen extends StatefulWidget {
  final String incidentId;
  const IncidentDetailScreen({super.key, required this.incidentId});

  @override
  State<IncidentDetailScreen> createState() => _IncidentDetailScreenState();
}

class _IncidentDetailScreenState extends State<IncidentDetailScreen> {
  String? _selectedVote;

  @override
  void initState() {
    super.initState();
    context.read<IncidentBloc>().add(LoadIncidentDetail(widget.incidentId));
  }

  void _recordVote(String voteKey) {
    setState(() => _selectedVote = voteKey);
    ScaffoldMessenger.of(context).showSnackBar(
      SnackBar(content: Text(context.tr(voteKey))),
    );
  }

  @override
  Widget build(BuildContext context) {
    final theme = Theme.of(context);
    final scheme = theme.colorScheme;

    return Scaffold(
      appBar: AppBar(
        title: Text(context.tr('incidentDetails')),
        actions: const [LanguageSwitcher()],
      ),
      body: GlassBackdrop(
        child: Column(
          children: [
            const LiveConnectionBanner(),
            Expanded(
              child: BlocBuilder<IncidentBloc, IncidentState>(
                builder: (context, state) {
                  if (state.isLoading || state.currentIncident == null) {
                    return const Padding(
                      padding: EdgeInsets.all(AppSpacing.lg),
                      child: Column(
                        children: [
                          LoadingShimmer(height: 200),
                          SizedBox(height: AppSpacing.lg),
                          LoadingShimmer(height: 24, width: 150),
                          SizedBox(height: AppSpacing.sm),
                          LoadingShimmer(height: 60),
                        ],
                      ),
                    );
                  }

                  final incident = state.currentIncident!;
                  return ListView(
                    padding: const EdgeInsets.all(AppSpacing.lg),
                    children: [
                      GlassSurface(
                        child: Column(
                          crossAxisAlignment: CrossAxisAlignment.start,
                          children: [
                            Row(
                              mainAxisAlignment: MainAxisAlignment.spaceBetween,
                              children: [
                                Expanded(
                                  child: Text(
                                    context.tr(incident.category.name),
                                    style: theme.textTheme.headlineSmall,
                                  ),
                                ),
                                const SizedBox(width: AppSpacing.sm),
                                SeverityBadge(severity: incident.severity),
                              ],
                            ),
                            const SizedBox(height: AppSpacing.md),
                            Text(
                              incident.description ??
                                  context.tr('noDescription'),
                              style: theme.textTheme.bodyLarge,
                            ),
                          ],
                        ),
                      ),
                      const SizedBox(height: AppSpacing.lg),
                      GlassSurface(
                        child: Column(
                          crossAxisAlignment: CrossAxisAlignment.start,
                          children: [
                            Text(
                              context.tr('media'),
                              style: theme.textTheme.titleMedium,
                            ),
                            const SizedBox(height: AppSpacing.md),
                            ClipRRect(
                              borderRadius: BorderRadius.circular(AppRadii.md),
                              child: CachedNetworkImage(
                                imageUrl: 'https://via.placeholder.com/600x400',
                                placeholder: (context, url) =>
                                    const LoadingShimmer(height: 200),
                                errorWidget: (context, url, error) => Container(
                                  height: 180,
                                  color: scheme.surfaceContainerHighest,
                                  alignment: Alignment.center,
                                  child: Icon(
                                    Icons.broken_image_outlined,
                                    color: scheme.onSurfaceVariant,
                                    size: 36,
                                  ),
                                ),
                                height: 200,
                                width: double.infinity,
                                fit: BoxFit.cover,
                              ),
                            ),
                          ],
                        ),
                      ),
                      const SizedBox(height: AppSpacing.lg),
                      GlassSurface(
                        child: Row(
                          children: [
                            Expanded(
                              child: Semantics(
                                button: true,
                                selected: _selectedVote == 'verify',
                                label: context.tr('verify'),
                                child: FilledButton.icon(
                                  onPressed: () => _recordVote('verify'),
                                  icon: const Icon(Icons.thumb_up_rounded),
                                  label: Text(context.tr('verify')),
                                  style: FilledButton.styleFrom(
                                    backgroundColor: scheme.tertiary,
                                    foregroundColor: scheme.onTertiary,
                                  ),
                                ),
                              ),
                            ),
                            const SizedBox(width: AppSpacing.md),
                            Expanded(
                              child: Semantics(
                                button: true,
                                selected: _selectedVote == 'deny',
                                label: context.tr('deny'),
                                child: FilledButton.icon(
                                  onPressed: () => _recordVote('deny'),
                                  icon: const Icon(Icons.thumb_down_rounded),
                                  label: Text(context.tr('deny')),
                                  style: FilledButton.styleFrom(
                                    backgroundColor: scheme.error,
                                    foregroundColor: scheme.onError,
                                  ),
                                ),
                              ),
                            ),
                          ],
                        ),
                      ),
                    ],
                  );
                },
              ),
            ),
          ],
        ),
      ),
    );
  }
}
