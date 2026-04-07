import 'package:flutter/material.dart';

class Build extends StatelessWidget {
  const Build({super.key});

  @override
  Widget build(BuildContext context) {
    return LayoutBuilder(
      builder: (context, constraints) {
        double screenWidth = constraints.maxWidth;
        bool isTablet = screenWidth > 600;

        double imageWidth = isTablet ? screenWidth * 0.5 : screenWidth;

        return Container(
          color: const Color.fromRGBO(255, 255, 255, 1),
          alignment: Alignment.topCenter,
          child: Column(
            mainAxisSize: MainAxisSize.min,
            children: [
              Transform.translate(
                offset: Offset(0.0, 100.0),
                child: Image.asset(
                  "lib/assets/intro/build.jpg",
                  fit: BoxFit.fitWidth,
                  width: imageWidth,
                ),
              ),
              const SizedBox(height: 100),
              const Center(
                child: Text(
                  "Build custom automations",
                  style: TextStyle(
                    fontSize: 22,
                    fontWeight: FontWeight.bold,
                    color: Colors.black,
                  ),
                ),
              ),
            ],
          ),
        );
      },
    );
  }
}
