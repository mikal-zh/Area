import 'package:flutter/material.dart';

class Explore extends StatelessWidget {
  const Explore({super.key});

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
                  "lib/assets/intro/explore.jpg",
                  fit: BoxFit.fitWidth,
                  width: imageWidth,
                ),
              ),
              const SizedBox(height: 100),
              const Center(
                child: Text(
                  "Explore 100,000s of Applets",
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
