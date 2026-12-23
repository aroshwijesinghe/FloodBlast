import 'package:flood_blast/shared/widgets/language_switcher.dart';
import 'package:flood_blast/app/app_language.dart';
import 'package:flutter/material.dart';
import 'package:flutter_bloc/flutter_bloc.dart';
import 'package:go_router/go_router.dart';
import 'package:image_picker/image_picker.dart';
import 'dart:io';

import '../bloc/incident_bloc.dart';
import '../bloc/incident_event.dart';
import '../bloc/incident_state.dart';
import '../../../data/enums/app_enums.dart';
import '../../../data/models/incident.dart';
import '../../../data/models/geo_point.dart';
import '../../../shared/theme/app_theme.dart';
import '../../../shared/widgets/connection_status_bar.dart';
import '../../../shared/widgets/glass_surface.dart';

class CreateIncidentScreen extends StatefulWidget {
  const CreateIncidentScreen({super.key});

  @override
  State<CreateIncidentScreen> createState() => _CreateIncidentScreenState();
}

class _CreateIncidentScreenState extends State<CreateIncidentScreen> {
  int _currentStep = 0;

  IncidentCategory? _selectedCategory;
  final _descController = TextEditingController();
  final List<File> _images = [];

  // Victim details
  int _pregnant = 0;
  int _elderly = 0;
  int _disabled = 0;
  int _wounded = 0;
  int _children = 0;

  final ImagePicker _picker = ImagePicker();

  @override
  void dispose() {
    _descController.dispose();
    super.dispose();
  }

  Future<void> _pickImage() async {
    final XFile? image = await _picker.pickImage(source: ImageSource.camera);
    if (image != null) {
      setState(() {
        _images.add(File(image.path));
      });
    }
  }

  void _submit() {
    if (_selectedCategory == null ||
        _descController.text.isEmpty ||
        _images.isEmpty) {
      ScaffoldMessenger.of(context).showSnackBar(
        SnackBar(content: Text(context.tr('missingReportDetails'))),
      );
      return;
    }

    final incident = Incident(
      id: DateTime.now().millisecondsSinceEpoch.toString(),
      category: _selectedCategory!,
      severity: IncidentSeverity.medium, // Default for now
      status: IncidentStatus.active,
      location: const GeoPoint(latitude: 7.8731, longitude: 80.7718),
      reporterId: 'dummy_user_1',
      description: _descController.text,
      createdAt: DateTime.now(),
    );

    context.read<IncidentBloc>().add(
          CreateIncident(
            incident: incident,
            mediaPaths: _images.map((e) => e.path).toList(),
          ),
        );
  }

  Widget _buildCounterRow(String label, int value, ValueChanged<int> onChanged) {
    final theme = Theme.of(context);
    return Padding(
      padding: const EdgeInsets.only(bottom: AppSpacing.sm),
      child: Row(
        children: [
          Expanded(
            child: Text(label, style: theme.textTheme.bodyMedium),
          ),
          IconButton(
            tooltip: 'Decrease $label',
            onPressed: value > 0 ? () => onChanged(value - 1) : null,
            icon: const Icon(Icons.remove_circle_outline_rounded),
          ),
          SizedBox(
            width: 32,
            child: Text(
              '$value',
              textAlign: TextAlign.center,
              style: theme.textTheme.titleMedium,
            ),
          ),
          IconButton(
            tooltip: 'Increase $label',
            onPressed: () => onChanged(value + 1),
            icon: const Icon(Icons.add_circle_outline_rounded),
          ),
        ],
      ),
    );
  }

  @override
  Widget build(BuildContext context) {
    final totalVulnerable =
        _pregnant + _elderly + _disabled + _wounded + _children;

    return BlocListener<IncidentBloc, IncidentState>(
      listener: (context, state) {
        if (state.isSuccess) {
          context.pop();
        } else if (state.error != null) {
          ScaffoldMessenger.of(context).showSnackBar(
            SnackBar(content: Text(state.error!)),
          );
        }
      },
      child: Scaffold(
        appBar: AppBar(
          title: Text(context.tr('reportIncident')),
          actions: const [LanguageSwitcher()],
        ),
        body: GlassBackdrop(
          child: Column(
            children: [
              const LiveConnectionBanner(),
              Expanded(
                child: Stepper(
                  currentStep: _currentStep,
                  onStepTapped: (step) => setState(() => _currentStep = step),
                  onStepContinue: () {
                    if (_currentStep < 5) {
                      setState(() => _currentStep += 1);
                    } else {
                      _submit();
                    }
                  },
                  onStepCancel: () {
                    if (_currentStep > 0) {
                      setState(() => _currentStep -= 1);
                    } else {
                      context.pop();
                    }
                  },
                  steps: [
                    Step(
                      title: Text(context.tr('category')),
                      content: GlassSurface(
                        padding: const EdgeInsets.all(AppSpacing.md),
                        child: DropdownButtonFormField<IncidentCategory>(
                          initialValue: _selectedCategory,
                          decoration: InputDecoration(
                            labelText: context.tr('category'),
                          ),
                          items: IncidentCategory.values.map((cat) {
                            return DropdownMenuItem(
                              value: cat,
                              child: Text(context.tr(cat.name)),
                            );
                          }).toList(),
                          onChanged: (val) =>
                              setState(() => _selectedCategory = val),
                        ),
                      ),
                      isActive: _currentStep >= 0,
                    ),
                    Step(
                      title: Text(context.tr('descriptionVoice')),
                      content: GlassSurface(
                        padding: const EdgeInsets.all(AppSpacing.md),
                        child: TextField(
                          controller: _descController,
                          maxLines: 3,
                          decoration: InputDecoration(
                            labelText: context.tr('descriptionVoice'),
                            hintText: context.tr('describe'),
                          ),
                        ),
                      ),
                      isActive: _currentStep >= 1,
                    ),
                    Step(
                      title: Text(context.tr('images')),
                      content: GlassSurface(
                        padding: const EdgeInsets.all(AppSpacing.md),
                        child: Column(
                          crossAxisAlignment: CrossAxisAlignment.stretch,
                          children: [
                            FilledButton.tonalIcon(
                              onPressed: _pickImage,
                              icon: const Icon(Icons.camera_alt_outlined),
                              label: Text(context.tr('takePhoto')),
                            ),
                            if (_images.isNotEmpty) ...[
                              const SizedBox(height: AppSpacing.md),
                              Wrap(
                                spacing: AppSpacing.sm,
                                runSpacing: AppSpacing.sm,
                                children: _images
                                    .map(
                                      (f) => ClipRRect(
                                        borderRadius: BorderRadius.circular(
                                          AppRadii.sm,
                                        ),
                                        child: Image.file(
                                          f,
                                          width: 80,
                                          height: 80,
                                          fit: BoxFit.cover,
                                        ),
                                      ),
                                    )
                                    .toList(),
                              ),
                            ],
                          ],
                        ),
                      ),
                      isActive: _currentStep >= 2,
                    ),
                    Step(
                      title: Text(context.tr('victimDetails')),
                      content: GlassSurface(
                        padding: const EdgeInsets.all(AppSpacing.md),
                        child: Column(
                          crossAxisAlignment: CrossAxisAlignment.start,
                          children: [
                            _buildCounterRow(
                              context.tr('pregnant'),
                              _pregnant,
                              (v) => setState(() => _pregnant = v),
                            ),
                            _buildCounterRow(
                              context.tr('elderly'),
                              _elderly,
                              (v) => setState(() => _elderly = v),
                            ),
                            _buildCounterRow(
                              context.tr('disabled'),
                              _disabled,
                              (v) => setState(() => _disabled = v),
                            ),
                            _buildCounterRow(
                              context.tr('wounded'),
                              _wounded,
                              (v) => setState(() => _wounded = v),
                            ),
                            _buildCounterRow(
                              context.tr('children'),
                              _children,
                              (v) => setState(() => _children = v),
                            ),
                          ],
                        ),
                      ),
                      isActive: _currentStep >= 3,
                    ),
                    Step(
                      title: Text(context.tr('contactDetails')),
                      content: GlassSurface(
                        padding: const EdgeInsets.all(AppSpacing.md),
                        child: Text(context.tr('exposureDetails')),
                      ),
                      isActive: _currentStep >= 4,
                    ),
                    Step(
                      title: Text(context.tr('review')),
                      content: GlassSurface(
                        padding: const EdgeInsets.all(AppSpacing.md),
                        child: Column(
                          crossAxisAlignment: CrossAxisAlignment.start,
                          children: [
                            Text(
                              context.tr('reviewSubmit'),
                              style: Theme.of(context).textTheme.titleMedium,
                            ),
                            const SizedBox(height: AppSpacing.sm),
                            Text(
                              "${context.tr('category')}: ${_selectedCategory != null ? context.tr(_selectedCategory!.name) : '—'}",
                            ),
                            Text(
                              "${context.tr('images')}: ${_images.length}",
                            ),
                            Text(
                              "${context.tr('vulnerableGroups')}: $totalVulnerable",
                            ),
                          ],
                        ),
                      ),
                      isActive: _currentStep >= 5,
                    ),
                  ],
                ),
              ),
            ],
          ),
        ),
      ),
    );
  }
}
