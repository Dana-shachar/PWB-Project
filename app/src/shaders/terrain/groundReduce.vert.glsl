// A quad over the whole target; the viewport picks which cells it covers.
void main() {
  gl_Position = vec4(position.xy, 0.0, 1.0);
}
