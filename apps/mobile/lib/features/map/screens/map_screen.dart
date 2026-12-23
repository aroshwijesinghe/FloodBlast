import 'package:flood_blast/shared/widgets/language_switcher.dart';
import 'package:flood_blast/app/app_language.dart';
import 'package:flutter/material.dart';
import 'package:flutter_bloc/flutter_bloc.dart';
import 'package:google_maps_flutter/google_maps_flutter.dart';
import 'package:go_router/go_router.dart';

import '../bloc/map_bloc.dart';
import '../bloc/map_event.dart';
import '../bloc/map_state.dart';
import '../widgets/map_filter_bar.dart';
import '../widgets/incident_bottom_sheet.dart';
import '../../../data/models/incident.dart';
import '../../../shared/theme/app_theme.dart';
import '../../../shared/widgets/connection_status_bar.dart';
import '../../../shared/widgets/glass_surface.dart';

class MapScreen extends StatefulWidget {
  const MapScreen({super.key});

  @override
  State<MapScreen> createState() => _MapScreenState();
}

class _MapScreenState extends State<MapScreen> {
  static const CameraPosition _initialPosition = CameraPosition(
    target: LatLng(7.8731, 80.7718),
    zoom: 7.0,
  );

  GoogleMapController? _mapController;

  @override
  void initState() {
    super.initState();
    context.read<MapBloc>().add(LoadIncidents());
  }

  void _onMarkerTapped(Incident incident) {
    context.read<MapBloc>().add(SelectMarker(incident.id));
    showModalBottomSheet(
      context: context,
      backgroundColor: Colors.transparent,
      isScrollControlled: true,
      builder: (context) => IncidentBottomSheet(incident: incident),
    );
  }

  @override
  Widget build(BuildContext context) {
    final scheme = Theme.of(context).colorScheme;

    return Scaffold(
      appBar: AppBar(
        title: const Text('FloodBlast'),
        actions: [
          const LanguageSwitcher(),
          IconButton(
            tooltip: context.tr('contacts'),
            icon: const Icon(Icons.contacts_outlined),
            onPressed: () => context.push('/contacts'),
          ),
          IconButton(
            tooltip: context.tr('login'),
            icon: const Icon(Icons.person_outline_rounded),
            onPressed: () => context.push('/auth/login'),
          ),
        ],
      ),
      body: BlocBuilder<MapBloc, MapState>(
        builder: (context, state) {
          final Set<Marker> markers = state.incidents.map((incident) {
            return Marker(
              markerId: MarkerId(incident.id),
              position: LatLng(
                incident.location.latitude,
                incident.location.longitude,
              ),
              onTap: () => _onMarkerTapped(incident),
            );
          }).toSet();

          return Stack(
            children: [
              GoogleMap(
                initialCameraPosition: _initialPosition,
                onMapCreated: (controller) => _mapController = controller,
                myLocationEnabled: true,
                myLocationButtonEnabled: true,
                markers: markers,
              ),
              Positioned(
                top: 0,
                left: 0,
                right: 0,
                child: Column(
                  mainAxisSize: MainAxisSize.min,
                  children: [
                    MapFilterBar(
                      selectedCategory: state.selectedCategory,
                      onFilterChanged: (category) {
                        context.read<MapBloc>().add(FilterByCategory(category));
                      },
                    ),
                    const LiveConnectionBanner(),
                    if (state.error != null)
                      GlassSurface(
                        margin: const EdgeInsets.symmetric(
                          horizontal: AppSpacing.md,
                          vertical: AppSpacing.xs,
                        ),
                        padding: const EdgeInsets.symmetric(
                          horizontal: AppSpacing.md,
                          vertical: AppSpacing.sm,
                        ),
                        tintColor: scheme.errorContainer.withValues(alpha: 0.92),
                        child: Row(
                          children: [
                            Icon(
                              Icons.error_outline_rounded,
                              color: scheme.onErrorContainer,
                              size: 18,
                            ),
                            const SizedBox(width: AppSpacing.sm),
                            Expanded(
                              child: Text(
                                state.error!,
                                style: TextStyle(
                                  color: scheme.onErrorContainer,
                                  fontWeight: FontWeight.w600,
                                ),
                              ),
                            ),
                            TextButton(
                              onPressed: () =>
                                  context.read<MapBloc>().add(LoadIncidents()),
                              child: const Icon(Icons.refresh_rounded),
                            ),
                          ],
                        ),
                      ),
                  ],
                ),
              ),
              if (state.isLoading)
                const Center(
                  child: GlassSurface(
                    padding: EdgeInsets.all(AppSpacing.xl),
                    child: CircularProgressIndicator(),
                  ),
                ),
            ],
          );
        },
      ),
      floatingActionButton: Semantics(
        button: true,
        label: context.tr('reportIncident'),
        child: FloatingActionButton.extended(
          onPressed: () => context.push('/incident/create'),
          icon: const Icon(Icons.warning_amber_rounded),
          label: Text(context.tr('reportIncident')),
          backgroundColor: scheme.error,
          foregroundColor: scheme.onError,
        ),
      ),
    );
  }
}
